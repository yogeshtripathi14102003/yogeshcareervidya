import Course from "../../../models/Admin/Course.js";
import University from "../../../models/Admin/University.js";
import Offering from "../../../models/Catalog/Offering.js";
import Specialization from "../../../models/Catalog/Specialization.js";
import { cache } from "../../common/services/cache.service.js";
import { cleanName, makeCourseResolver, normCourse, parseFeeRange, toSlug } from "./catalog.match.js";

// Offering is the source of truth. The older embedded lists — Course.universities and
// University.courses — are rebuilt from it, so every existing page and admin form keeps
// working and always shows the same data as the new catalog pages.

const idStr = (v) => String(v?._id ?? v ?? "");
const uniq = (ids) => [...new Set([...ids].map(idStr).filter(Boolean))];

export const invalidateCatalog = async () => {
  await Promise.all([cache.invalidatePrefix("catalog:"), cache.invalidatePrefix("http:/api/v1/catalog")]);
};

/** Course.universities ← its active offerings (with live university details). */
export async function rebuildCourseSnapshot(courseId) {
  const offerings = await Offering.find({ course: courseId, isActive: true })
    .populate("university", "name slug universityImage cardDescription description rating reviewsCount approvals")
    .populate("specializations", "name")
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  const universities = offerings
    .filter((o) => o.university)
    .map((o) => ({
      universityId: o.university._id,
      name: o.university.name || "",
      slug: o.university.slug || "",
      universityImage: o.university.universityImage || null,
      cardDescription: o.university.cardDescription || o.university.description || "",
      rating: Number(o.university.rating) || 0,
      reviewsCount: Number(o.university.reviewsCount) || 0,
      approvals: (o.university.approvals || []).map((a) => ({ name: a?.name || "", logo: a?.logo || null })),
      courseFees: {
        total: o.fees?.total || "",
        perSemester: o.fees?.perSemester || "",
        registration: o.fees?.registration || "",
        emiStartsFrom: o.fees?.emiFrom || "",
      },
      duration: o.duration || "",
      specializations: (o.specializations || []).map((s) => s?.name).filter(Boolean),
      mode: o.mode || "Online",
      eligibility: o.eligibility || "",
      applyLink: o.applyLink || "",
      brochureLink: o.brochureLink || "",
      displayOrder: o.displayOrder || 0,
      isTopRated: !!o.isTopRated,
      badgeText: o.badgeText || "",
    }));
  await Course.updateOne({ _id: courseId }, { $set: { universities } });
}

/**
 * University.courses ← its offerings. Keeps the admin's own extras (logo, details) on
 * entries that already exist and adds missing ones. An entry is only removed when its link
 * was deleted on purpose (`drop` = those course ids) — never just because no offering was
 * found yet, so a half-finished sync can never wipe a university's list.
 */
export async function rebuildUniversityCourses(universityId, { drop = [] } = {}) {
  const uni = await University.findById(universityId).select("courses").lean();
  if (!uni) return;
  const offerings = await Offering.find({ university: universityId, isActive: true })
    .populate("course", "name slug courseLogo duration")
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  const live = offerings.filter((o) => o.course);
  const dropIds = new Set(drop.map(idStr));
  const entries = (uni.courses || []).filter((e) => !(e.courseId && dropIds.has(idStr(e.courseId))));

  for (const o of live) {
    const c = o.course;
    let e = entries.find((x) => idStr(x.courseId) === idStr(c));
    if (!e) e = entries.find((x) => !x.courseId && normCourse(x.name) === normCourse(c.name));
    if (!e) {
      e = { name: c.name, logo: c.courseLogo?.url || null, details: "" };
      entries.push(e);
    }
    e.courseId = c._id;
    e.courseSlug = c.slug || "";
    if (o.fees?.total) e.fees = o.fees.total;
    if (o.duration) e.duration = o.duration;
    if (o.details) e.details = o.details;
  }
  await University.updateOne({ _id: universityId }, { $set: { courses: entries } });
}

const offeringFields = (src) => {
  const fees = src.fees || {};
  const total = fees.total ?? src.courseFees?.total ?? src.feesText ?? "";
  const range = parseFeeRange(total);
  return {
    fees: {
      total: total || "",
      perSemester: fees.perSemester ?? src.courseFees?.perSemester ?? "",
      registration: fees.registration ?? src.courseFees?.registration ?? "",
      emiFrom: fees.emiFrom ?? src.courseFees?.emiStartsFrom ?? "",
      amount: fees.amount ?? range?.min ?? null,
      amountMax: fees.amount ?? range?.max ?? null,
    },
    ...(src.duration !== undefined && { duration: src.duration || "" }),
    ...(src.mode !== undefined && { mode: src.mode || "Online" }),
    ...(src.eligibility !== undefined && { eligibility: src.eligibility || "" }),
    ...(src.details !== undefined && { details: src.details || "" }),
    ...(src.applyLink !== undefined && { applyLink: src.applyLink || "" }),
    ...(src.brochureLink !== undefined && { brochureLink: src.brochureLink || "" }),
    ...(src.displayOrder !== undefined && { displayOrder: Number(src.displayOrder) || 0 }),
    ...(src.isTopRated !== undefined && { isTopRated: !!src.isTopRated }),
    ...(src.badgeText !== undefined && { badgeText: src.badgeText || "" }),
    ...(src.isActive !== undefined && { isActive: !!src.isActive }),
  };
};

/** Specialization ids for names on one course; creates the missing ones so nothing stays unlinked. */
export async function specializationIdsFor(courseId, names = [], { create = true } = {}) {
  const wanted = [...new Map(names.map(cleanName).filter(Boolean).map((n) => [toSlug(n), n])).entries()];
  if (!wanted.length) return [];
  const course = await Course.findById(courseId).select("domain").lean();
  const existing = await Specialization.find({ course: courseId, slug: { $in: wanted.map(([s]) => s) } }).select("slug").lean();
  const bySlug = new Map(existing.map((s) => [s.slug, s._id]));
  if (create) {
    for (const [slug, name] of wanted) {
      if (bySlug.has(slug)) continue;
      const doc = await Specialization.findOneAndUpdate(
        { course: courseId, slug },
        { $setOnInsert: { course: courseId, slug, name, domain: course?.domain || null } },
        { upsert: true, new: true }
      );
      bySlug.set(slug, doc._id);
    }
  }
  return wanted.map(([s]) => bySlug.get(s)).filter(Boolean);
}

/** After the university admin form is saved: its course list → offerings. */
export async function syncFromUniversity(universityId) {
  const uni = await University.findById(universityId).select("courses").lean();
  if (!uni) return { linked: 0, unmatched: [] };
  const courses = await Course.find().select("name slug aliases").lean();
  const resolve = makeCourseResolver(courses);
  const byId = new Map(courses.map((c) => [idStr(c), c]));

  const before = await Offering.find({ university: universityId }).select("course").lean();
  const keep = new Set();
  const unmatched = [];
  for (const e of uni.courses || []) {
    const course = (e.courseId && byId.get(idStr(e.courseId))) || resolve(e.name);
    if (!course) {
      unmatched.push(e.name);
      continue;
    }
    keep.add(idStr(course));
    await Offering.updateOne(
      { university: universityId, course: course._id },
      { $set: offeringFields({ feesText: e.fees, duration: e.duration && e.duration !== "N/A" ? e.duration : undefined, details: e.details }) },
      { upsert: true }
    );
  }
  const removed = before.filter((o) => !keep.has(idStr(o.course))).map((o) => o.course);
  if (removed.length) await Offering.deleteMany({ university: universityId, course: { $in: removed } });

  await rebuildUniversityCourses(universityId);
  for (const c of uniq([...keep, ...removed])) await rebuildCourseSnapshot(c);
  await invalidateCatalog();
  return { linked: keep.size, unmatched };
}

/** After "universities of this course" is saved on the course admin page: list → offerings. */
export async function syncFromCourseUniversities(courseId, list = []) {
  const before = await Offering.find({ course: courseId }).select("university").lean();
  const keep = new Set();
  for (const item of list) {
    const uid = idStr(item.universityId);
    if (!/^[a-f\d]{24}$/i.test(uid)) continue;
    keep.add(uid);
    const specIds = await specializationIdsFor(courseId, item.specializations || []);
    await Offering.updateOne(
      { university: uid, course: courseId },
      { $set: { ...offeringFields(item), specializations: specIds } },
      { upsert: true }
    );
  }
  const removed = before.filter((o) => !keep.has(idStr(o.university))).map((o) => o.university);
  if (removed.length) await Offering.deleteMany({ course: courseId, university: { $in: removed } });

  await rebuildCourseSnapshot(courseId);
  for (const u of uniq(keep)) await rebuildUniversityCourses(u);
  for (const u of uniq(removed)) await rebuildUniversityCourses(u, { drop: [courseId] });
  await invalidateCatalog();
}

/** One offering saved from the catalog admin (fees, specializations…). */
export async function saveOffering({ university, course, specializations, specializationNames, ...rest }) {
  const specIds = specializations ?? (specializationNames ? await specializationIdsFor(course, specializationNames) : undefined);
  const doc = await Offering.findOneAndUpdate(
    { university, course },
    { $set: { ...offeringFields(rest), ...(specIds && { specializations: specIds }) } },
    { upsert: true, new: true, runValidators: true }
  );
  await rebuildCourseSnapshot(course);
  await rebuildUniversityCourses(university);
  await invalidateCatalog();
  return doc;
}

export async function removeOffering(id) {
  const doc = await Offering.findByIdAndDelete(id);
  if (doc) {
    await rebuildCourseSnapshot(doc.course);
    await rebuildUniversityCourses(doc.university, { drop: [doc.course] });
    await invalidateCatalog();
  }
  return doc;
}

/** Course or university deleted: drop its offerings and fix the other side. */
export async function onCourseDeleted(courseId) {
  const offs = await Offering.find({ course: courseId }).select("university").lean();
  await Offering.deleteMany({ course: courseId });
  await Specialization.deleteMany({ course: courseId });
  for (const u of uniq(offs.map((o) => o.university))) await rebuildUniversityCourses(u, { drop: [courseId] });
  await invalidateCatalog();
}

export async function onUniversityDeleted(universityId) {
  const offs = await Offering.find({ university: universityId }).select("course").lean();
  await Offering.deleteMany({ university: universityId });
  for (const c of uniq(offs.map((o) => o.course))) await rebuildCourseSnapshot(c);
  await invalidateCatalog();
}

/**
 * After the course admin form is saved. `universities` (when the form sent them) become
 * offerings; every specialization name gets a Specialization record (new ones only — admins
 * remove specializations from the catalog screen, never by accident from a text list).
 */
export async function afterCourseSaved(courseId, { universities, specializationNames } = {}) {
  if (Array.isArray(specializationNames) && specializationNames.length) await specializationIdsFor(courseId, specializationNames);
  if (Array.isArray(universities)) await syncFromCourseUniversities(courseId, universities);
  else {
    await rebuildCourseSnapshot(courseId);
    await invalidateCatalog();
  }
}

/** Wraps a sync call so a link problem is logged but never fails the admin's save. */
export const safeSync = async (label, fn) => {
  try {
    return await fn();
  } catch (err) {
    console.error(`[catalog sync] ${label} failed:`, err?.message || err);
    return null;
  }
};
