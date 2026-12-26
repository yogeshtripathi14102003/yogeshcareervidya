import mongoose from "mongoose";
import Course from "../../../models/Admin/Course.js";
import University from "../../../models/Admin/University.js";
import Blog from "../../../models/Admin/blogModel.js";
import Domain from "../../../models/Catalog/Domain.js";
import Offering from "../../../models/Catalog/Offering.js";
import Specialization from "../../../models/Catalog/Specialization.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";
import { couponService } from "../coupon/coupon.service.js";
import { invalidateCatalog } from "./catalog.sync.js";
import { normText } from "./catalog.match.js";

const PUBLISHED = { status: { $ne: "draft" } };
const oid = (v) => new mongoose.Types.ObjectId(String(v));
const idStr = (v) => String(v?._id ?? v ?? "");
const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const page = ({ page = 1, limit = 12 }) => ({ page: Math.max(1, +page || 1), limit: Math.min(60, Math.max(1, +limit || 12)) });
const pagination = (p, total) => ({ page: p.page, limit: p.limit, total, totalPages: Math.max(1, Math.ceil(total / p.limit)) });

const UNI_CARD = "name slug universityImage cardDescription approvals rating reviewsCount location establishedYear";
const COURSE_CARD = "name slug category duration courseLogo domain tag";

const feeView = (o) => ({ total: o.fees?.total || "", amount: o.fees?.amount ?? null, amountMax: o.fees?.amountMax ?? null, perSemester: o.fees?.perSemester || "", emiFrom: o.fees?.emiFrom || "" });

async function domainBySlug(slug) {
  if (!slug) return null;
  const d = await Domain.findOne({ slug, isActive: true }).lean();
  if (!d) throw new ApiError(404, "Domain not found");
  return d;
}
async function courseBySlug(slug, { lean = true } = {}) {
  const c = await Course.findOne({ slug, ...PUBLISHED });
  if (!c) throw new ApiError(404, "Course not found");
  return lean ? c.toObject() : c;
}

/** Blogs about any of these things; falls back to title/tag matches so new pages are never empty. */
async function relatedBlogs({ courses = [], universities = [], specializations = [], domains = [], words = [] }, limit = 6) {
  const or = [];
  if (courses.length) or.push({ "related.courses": { $in: courses.map(oid) } });
  if (universities.length) or.push({ "related.universities": { $in: universities.map(oid) } });
  if (specializations.length) or.push({ "related.specializations": { $in: specializations.map(oid) } });
  if (domains.length) or.push({ "related.domains": { $in: domains.map(oid) } });
  const select = "title slug category image createdAt reads author.name";
  let rows = or.length ? await Blog.find({ $or: or }).select(select).sort({ createdAt: -1 }).limit(limit).lean() : [];
  const terms = words.map((w) => String(w || "").trim()).filter((w) => w.length > 2);
  if (rows.length < limit && terms.length) {
    const rx = terms.map((w) => new RegExp(`\\b${escapeRx(w)}\\b`, "i"));
    const more = await Blog.find({ _id: { $nin: rows.map((b) => b._id) }, $or: [{ title: { $in: rx } }, { tags: { $in: rx } }, { category: { $in: rx } }] })
      .select(select).sort({ createdAt: -1 }).limit(limit - rows.length).lean();
    rows = rows.concat(more);
  }
  return rows.map((b) => ({ _id: b._id, title: b.title, slug: b.slug, category: b.category, image: b.image?.url || "", createdAt: b.createdAt, author: b.author?.name || "" }));
}

const publicCoupons = (filter) => couponService.listPublic({ ...filter, limit: 6 }).catch(() => []);

// Short course name for search words: "Online MBA" → "MBA".
const shortWord = (name = "") => String(name).replace(/\([^)]*\)/g, "").replace(/\bonline\b/i, "").trim();

// Which universities teach a specialization. An offering (university × course) teaches it when
// the admin ticked it — or when the admin hasn't ticked any specialization for that course yet
// ("open" offering: the university is assumed to offer all of the course's specializations).
// Ticking specializations on an offering makes its answer exact from then on.
const NO_SPECS = { $or: [{ specializations: { $size: 0 } }, { specializations: { $exists: false } }] };
const teachesSpec = (specIds, courseIds) => ({
  $or: [{ specializations: { $in: specIds } }, { course: { $in: courseIds }, ...NO_SPECS }],
});
const teaches = (offering, spec) => {
  const list = offering.specializations || [];
  return list.length ? list.some((x) => idStr(x?._id || x) === idStr(spec)) : idStr(offering.course?._id || offering.course) === idStr(spec.course);
};
/** Universities (and lowest fee) per specialization, for a list of specialization docs { _id, course }. */
async function specUniversityCounts(specs) {
  if (!specs.length) return new Map();
  const ids = specs.map((x) => x._id);
  const courseIds = [...new Set(specs.map((x) => idStr(x.course?._id || x.course)))].map(oid);
  const [explicit, open] = await Promise.all([
    Offering.aggregate([{ $match: { isActive: true, specializations: { $in: ids } } }, { $unwind: "$specializations" }, { $match: { specializations: { $in: ids } } }, { $group: { _id: "$specializations", n: { $sum: 1 }, minFee: { $min: "$fees.amount" } } }]),
    Offering.aggregate([{ $match: { isActive: true, course: { $in: courseIds }, ...NO_SPECS } }, { $group: { _id: "$course", n: { $sum: 1 }, minFee: { $min: "$fees.amount" } } }]),
  ]);
  const ex = new Map(explicit.map((c) => [idStr(c._id), c]));
  const op = new Map(open.map((c) => [idStr(c._id), c]));
  const minOf = (...v) => (v.filter((x) => x != null).length ? Math.min(...v.filter((x) => x != null)) : null);
  return new Map(specs.map((x) => {
    const a = ex.get(idStr(x)) || {};
    const b = op.get(idStr(x.course?._id || x.course)) || {};
    return [idStr(x), { n: (a.n || 0) + (b.n || 0), minFee: minOf(a.minFee, b.minFee) }];
  }));
}

export const catalogService = {
  // ---------------------------------------------------------------- domains
  async domains() {
    return cache.wrap("catalog:domains", 300, async () => {
      const [domains, courses, offers, specs] = await Promise.all([
        Domain.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
        Course.find(PUBLISHED).select(COURSE_CARD).sort({ name: 1 }).lean(),
        Offering.aggregate([{ $match: { isActive: true } }, { $group: { _id: "$course", universities: { $sum: 1 }, minFee: { $min: "$fees.amount" } } }]),
        Specialization.aggregate([{ $match: { status: "published" } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
      ]);
      const stat = new Map(offers.map((o) => [idStr(o._id), o]));
      const specCount = new Map(specs.map((s) => [idStr(s._id), s.n]));
      return domains.map((d) => {
        const list = courses
          .filter((c) => idStr(c.domain) === idStr(d))
          .map((c) => ({ _id: c._id, name: c.name, slug: c.slug, level: c.category || "", duration: c.duration || "", logo: c.courseLogo?.url || "", tag: c.tag || "", specializations: specCount.get(idStr(c)) || 0, universities: stat.get(idStr(c))?.universities || 0, minFee: stat.get(idStr(c))?.minFee ?? null }));
        return { _id: d._id, name: d.name, slug: d.slug, shortName: d.shortName, description: d.description, icon: d.icon, courseCount: list.length, courses: list };
      });
    });
  },

  // ---------------------------------------------------------------- courses
  async listCourses(q) {
    const p = page(q);
    const filter = { ...PUBLISHED };
    if (q.domain) filter.domain = (await domainBySlug(q.domain))._id;
    if (q.level) filter.category = new RegExp(`^${escapeRx(q.level)}$`, "i");
    if (q.q) {
      const rx = new RegExp(escapeRx(q.q.trim()), "i");
      filter.$or = [{ name: rx }, { aliases: rx }, { specializations: rx }];
    }
    if (q.university) {
      const uni = await University.findOne({ slug: q.university }).select("_id").lean();
      const ids = uni ? await Offering.distinct("course", { university: uni._id, isActive: true }) : [];
      filter._id = { $in: ids };
    }
    const [rows, total] = await Promise.all([
      Course.find(filter).select(COURSE_CARD).populate("domain", "name slug").sort(q.sort === "name" ? { name: 1 } : { createdAt: 1 }).skip((p.page - 1) * p.limit).limit(p.limit).lean(),
      Course.countDocuments(filter),
    ]);
    const ids = rows.map((r) => r._id);
    const [stats, specCounts] = await Promise.all([
      Offering.aggregate([{ $match: { course: { $in: ids }, isActive: true } }, { $group: { _id: "$course", universities: { $sum: 1 }, minFee: { $min: "$fees.amount" }, maxFee: { $max: "$fees.amount" } } }]),
      Specialization.aggregate([{ $match: { course: { $in: ids }, ...PUBLISHED } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
    ]);
    const st = new Map(stats.map((s) => [idStr(s._id), s]));
    const sc = new Map(specCounts.map((s) => [idStr(s._id), s.n]));
    const data = rows.map((c) => ({
      _id: c._id, name: c.name, slug: c.slug, level: c.category || "", duration: c.duration || "", tag: c.tag || "",
      logo: c.courseLogo?.url || "", domain: c.domain ? { name: c.domain.name, slug: c.domain.slug } : null,
      universities: st.get(idStr(c))?.universities || 0, minFee: st.get(idStr(c))?.minFee ?? null, maxFee: st.get(idStr(c))?.maxFee ?? null,
      specializations: sc.get(idStr(c)) || 0,
    }));
    return { data, pagination: pagination(p, total) };
  },

  // ---------------------------------------------------------------- universities (filters)
  /**
   * Universities filtered by what they teach and how: course, specialization, domain,
   * fee range, mode, approval, state, text. Fee/sort use the offering of the chosen course.
   */
  async listUniversities(q) {
    const p = page(q);
    const om = { isActive: true };
    let course = null;
    if (q.course) {
      course = await courseBySlug(q.course);
      om.course = course._id;
    } else if (q.domain) {
      const d = await domainBySlug(q.domain);
      om.course = { $in: await Course.distinct("_id", { domain: d._id, ...PUBLISHED }) };
    }
    if (q.specialization) {
      const sf = { slug: q.specialization, ...(course && { course: course._id }) };
      const specs = await Specialization.find(sf).select("_id course").lean();
      (om.$and ||= []).push(teachesSpec(specs.map((s) => s._id), [...new Set(specs.map((s) => idStr(s.course)))].map(oid)));
    }
    if (q.mode) om.mode = new RegExp(`^${escapeRx(q.mode)}$`, "i");
    // Fee ranges overlap the wanted budget: lowest ≤ max budget, highest ≥ min budget.
    if (q.feeMax != null) om["fees.amount"] = { $lte: +q.feeMax };
    if (q.feeMin != null) om.$or = [{ "fees.amountMax": { $gte: +q.feeMin } }, { "fees.amountMax": null, "fees.amount": { $gte: +q.feeMin } }];
    const narrowed = Object.keys(om).length > 1;

    const uf = { ...PUBLISHED };
    let offerBy = new Map();
    if (narrowed) {
      const offers = await Offering.find(om).select("university course fees duration mode specializations isTopRated badgeText").lean();
      for (const o of offers) {
        const k = idStr(o.university);
        const cur = offerBy.get(k);
        if (!cur || (o.fees?.amount ?? Infinity) < (cur.fees?.amount ?? Infinity)) offerBy.set(k, o);
      }
      uf._id = { $in: [...offerBy.keys()].map(oid) };
    }
    const all = await University.find(uf).select(UNI_CARD).lean();
    const counts = new Map(
      (await Offering.aggregate([{ $match: { university: { $in: all.map((u) => u._id) }, isActive: true } }, { $group: { _id: "$university", n: { $sum: 1 } } }])).map((c) => [idStr(c._id), c.n])
    );
    let rows = all.map((u) => {
      const o = offerBy.get(idStr(u));
      return {
        _id: u._id, name: u.name, slug: u.slug, image: u.universityImage || "", description: u.cardDescription || "",
        approvals: (u.approvals || []).map((a) => ({ name: a.name, logo: a.logo })), rating: u.rating || 0, reviewsCount: u.reviewsCount || 0,
        location: u.location || {}, establishedYear: u.establishedYear || null, courseCount: counts.get(idStr(u)) || 0,
        offering: o ? { fees: feeView(o), duration: o.duration, mode: o.mode, specializations: o.specializations?.length || 0, isTopRated: o.isTopRated, badgeText: o.badgeText } : null,
      };
    });

    const sorters = {
      "fees-asc": (a, b) => (a.offering?.fees.amount ?? Infinity) - (b.offering?.fees.amount ?? Infinity),
      "fees-desc": (a, b) => (b.offering?.fees.amount ?? -1) - (a.offering?.fees.amount ?? -1),
      rating: (a, b) => b.rating - a.rating,
      name: (a, b) => a.name.localeCompare(b.name),
      popular: (a, b) => (b.offering?.isTopRated ? 1 : 0) - (a.offering?.isTopRated ? 1 : 0) || b.courseCount - a.courseCount || a.name.localeCompare(b.name),
    };
    rows.sort(sorters[q.sort] || sorters.popular);

    // Filter options come from the list before approval / state / name are applied,
    // so choosing one approval still shows the others to switch to.
    const facets = {
      approvals: Object.entries(rows.flatMap((r) => r.approvals.map((a) => a.name)).reduce((m, n) => ((m[n] = (m[n] || 0) + 1), m), {}))
        .sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, count]) => ({ name, count })),
      states: [...new Set(rows.map((r) => r.location?.state).filter(Boolean))].sort(),
      modes: [...new Set(rows.map((r) => r.offering?.mode).filter(Boolean))].sort(),
      fee: (() => {
        const xs = rows.map((r) => r.offering?.fees.amount).filter((n) => n != null);
        return xs.length ? { min: Math.min(...xs), max: Math.max(...xs) } : null;
      })(),
    };
    if (q.approval) {
      const rx = new RegExp(`^${escapeRx(q.approval)}`, "i");
      rows = rows.filter((r) => r.approvals.some((a) => rx.test(a.name || "")));
    }
    if (q.state) rows = rows.filter((r) => (r.location?.state || "").toLowerCase() === q.state.toLowerCase());
    if (q.q) {
      const rx = new RegExp(escapeRx(q.q.trim()), "i");
      rows = rows.filter((r) => rx.test(r.name));
    }
    const total = rows.length;
    const data = rows.slice((p.page - 1) * p.limit, p.page * p.limit);
    return { data, facets, course: course ? { _id: course._id, name: course.name, slug: course.slug } : null, pagination: pagination(p, total) };
  },

  // ---------------------------------------------------------------- specializations
  async listSpecializations(q) {
    const p = page({ limit: 50, ...q });
    const filter = { ...PUBLISHED };
    if (q.course) filter.course = (await courseBySlug(q.course))._id;
    if (q.domain) filter.domain = (await domainBySlug(q.domain))._id;
    if (q.q) filter.name = new RegExp(escapeRx(q.q.trim()), "i");
    const [rows, total] = await Promise.all([
      Specialization.find(filter).select("name slug shortDescription image course duration order").populate("course", "name slug category").sort({ order: 1, name: 1 }).skip((p.page - 1) * p.limit).limit(p.limit).lean(),
      Specialization.countDocuments(filter),
    ]);
    const counts = await specUniversityCounts(rows.filter((r) => r.course));
    const data = rows.filter((s) => s.course).map((s) => ({
      _id: s._id, name: s.name, slug: s.slug, shortDescription: s.shortDescription, image: s.image, duration: s.duration,
      course: { name: s.course.name, slug: s.course.slug, level: s.course.category || "" },
      url: `/course/${s.course.slug}/${s.slug}`, universities: counts.get(idStr(s))?.n || 0, minFee: counts.get(idStr(s))?.minFee ?? null,
    }));
    return { data, pagination: pagination(p, total) };
  },

  // ---------------------------------------------------------------- connected pages
  /** Everything linked to a course: domain, specializations, universities + fees, blogs, coupons, similar courses. */
  async courseGraph(slug) {
    return cache.wrap(`catalog:course:${slug}`, 300, async () => {
      const course = await courseBySlug(slug);
      const [domain, specs, offerings, coupons] = await Promise.all([
        course.domain ? Domain.findById(course.domain).select("name slug").lean() : null,
        Specialization.find({ course: course._id, ...PUBLISHED }).select("name slug shortDescription image order").sort({ order: 1, name: 1 }).lean(),
        Offering.find({ course: course._id, isActive: true }).populate("university", UNI_CARD).sort({ displayOrder: 1, "fees.amount": 1 }).lean(),
        publicCoupons({ course: course._id }),
      ]);
      const [blogs, similar] = await Promise.all([
        relatedBlogs({ courses: [course._id], domains: domain ? [domain._id] : [], words: [shortWord(course.name)] }),
        domain ? Course.find({ domain: domain._id, _id: { $ne: course._id }, ...PUBLISHED }).select(COURSE_CARD).limit(8).lean() : [],
      ]);
      const specCount = new Map(specs.map((s) => [idStr(s), offerings.filter((o) => teaches(o, { ...s, course: course._id })).length]));
      return {
        course: { _id: course._id, name: course.name, slug: course.slug, level: course.category || "", duration: course.duration || "" },
        domain,
        specializations: specs.map((s) => ({ ...s, url: `/course/${course.slug}/${s.slug}`, universities: specCount.get(idStr(s)) || 0 })),
        universities: offerings.filter((o) => o.university).map((o) => ({
          _id: o.university._id, name: o.university.name, slug: o.university.slug, image: o.university.universityImage || "",
          approvals: (o.university.approvals || []).map((a) => a.name), rating: o.university.rating || 0,
          fees: feeView(o), duration: o.duration, mode: o.mode, isTopRated: o.isTopRated, badgeText: o.badgeText, specializations: (o.specializations || []).length,
        })),
        blogs,
        coupons,
        similarCourses: similar.map((c) => ({ name: c.name, slug: c.slug, level: c.category || "", logo: c.courseLogo?.url || "" })),
      };
    });
  },

  /** Everything linked to a university: courses (+fees, specializations), blogs, coupons, similar universities. */
  async universityGraph(slug) {
    return cache.wrap(`catalog:university:${slug}`, 300, async () => {
      const uni = await University.findOne({ slug, ...PUBLISHED }).select(UNI_CARD).lean();
      if (!uni) throw new ApiError(404, "University not found");
      const offerings = await Offering.find({ university: uni._id, isActive: true })
        .populate({ path: "course", select: COURSE_CARD, populate: { path: "domain", select: "name slug" } })
        .populate("specializations", "name slug")
        .sort({ displayOrder: 1 })
        .lean();
      const live = offerings.filter((o) => o.course && o.course.status !== "draft");
      const courseIds = live.map((o) => o.course._id);
      const [blogs, coupons, similarIds] = await Promise.all([
        relatedBlogs({ universities: [uni._id], words: [uni.name.split(/\s+/).slice(0, 2).join(" ")] }),
        publicCoupons({ university: uni._id }),
        Offering.aggregate([
          { $match: { course: { $in: courseIds }, university: { $ne: uni._id }, isActive: true } },
          { $group: { _id: "$university", shared: { $sum: 1 } } },
          { $sort: { shared: -1 } },
          { $limit: 6 },
        ]),
      ]);
      const similar = await University.find({ _id: { $in: similarIds.map((s) => s._id) }, ...PUBLISHED }).select("name slug universityImage approvals").lean();
      const domains = new Map();
      for (const o of live) if (o.course.domain) domains.set(idStr(o.course.domain), o.course.domain);
      return {
        university: { _id: uni._id, name: uni.name, slug: uni.slug, image: uni.universityImage || "" },
        domains: [...domains.values()].map((d) => ({ name: d.name, slug: d.slug })),
        courses: live.map((o) => ({
          _id: o.course._id, name: o.course.name, slug: o.course.slug, level: o.course.category || "", logo: o.course.courseLogo?.url || "",
          domain: o.course.domain ? { name: o.course.domain.name, slug: o.course.domain.slug } : null,
          fees: feeView(o), duration: o.duration || o.course.duration || "", mode: o.mode,
          specializations: (o.specializations || []).map((s) => ({ name: s.name, slug: s.slug, url: `/course/${o.course.slug}/${s.slug}` })),
        })),
        blogs,
        coupons,
        similarUniversities: similar.map((u) => ({ name: u.name, slug: u.slug, image: u.universityImage || "", approvals: (u.approvals || []).map((a) => a.name).slice(0, 3) })),
      };
    });
  },

  /** Specialization detail page: its own content + course + universities that teach it + blogs + coupons. */
  async specializationPage(courseSlug, specSlug) {
    return cache.wrap(`catalog:spec:${courseSlug}:${specSlug}`, 300, async () => {
      const course = await courseBySlug(courseSlug);
      const spec = await Specialization.findOne({ course: course._id, slug: specSlug, ...PUBLISHED }).lean();
      if (!spec) throw new ApiError(404, "Specialization not found");
      const [domain, siblings, offerings, coupons, blogs] = await Promise.all([
        Domain.findById(spec.domain || course.domain).select("name slug").lean(),
        Specialization.find({ course: course._id, _id: { $ne: spec._id }, ...PUBLISHED }).select("name slug shortDescription").sort({ order: 1, name: 1 }).lean(),
        Offering.find({ course: course._id, isActive: true }).populate("university", UNI_CARD).sort({ displayOrder: 1, "fees.amount": 1 }).lean(),
        publicCoupons({ course: course._id }),
        relatedBlogs({ specializations: [spec._id], courses: [course._id], words: [spec.name] }),
      ]);
      // Universities that teach this specialization (ticked, or course offered with none ticked yet).
      const confirmed = offerings.filter((o) => (o.specializations || []).some((s) => idStr(s) === idStr(spec)));
      const pool = offerings.filter((o) => teaches(o, spec));
      return {
        specialization: spec,
        course: { _id: course._id, name: course.name, slug: course.slug, level: course.category || "", duration: course.duration || "", logo: course.courseLogo?.url || "" },
        domain,
        universitiesConfirmed: confirmed.length > 0,
        universities: pool.filter((o) => o.university).map((o) => ({
          _id: o.university._id, name: o.university.name, slug: o.university.slug, image: o.university.universityImage || "",
          approvals: (o.university.approvals || []).map((a) => a.name), rating: o.university.rating || 0,
          fees: feeView(o), duration: o.duration, mode: o.mode, isTopRated: o.isTopRated, badgeText: o.badgeText,
        })),
        otherSpecializations: siblings.map((s) => ({ ...s, url: `/course/${course.slug}/${s.slug}` })),
        coupons,
        blogs,
      };
    });
  },

  /** Every published specialization URL (sitemap + static params). */
  async specializationPaths() {
    const rows = await Specialization.find(PUBLISHED).select("slug course updatedAt").populate("course", "slug status").lean();
    return rows.filter((s) => s.course?.slug && s.course.status !== "draft").map((s) => ({ course: s.course.slug, slug: s.slug, updatedAt: s.updatedAt }));
  },

  // ---------------------------------------------------------------- compare
  /** Side-by-side universities; with `course`, also that course's fees/duration/specializations at each. */
  async compare({ ids, course: courseSlug }) {
    const unis = await University.find({ _id: { $in: ids.map(oid) } })
      .select(`${UNI_CARD} highlights.points facts.factsPoints emiOptions.emiStartingFrom examPattern.mode lms.features`)
      .lean();
    const course = courseSlug ? await courseBySlug(courseSlug) : null;
    const offerings = await Offering.find({ university: { $in: unis.map((u) => u._id) }, isActive: true })
      .populate("course", "name slug").populate("specializations", "name").lean();
    const byUni = new Map();
    for (const o of offerings) {
      if (!o.course) continue;
      const k = idStr(o.university);
      if (!byUni.has(k)) byUni.set(k, []);
      byUni.get(k).push(o);
    }
    // Keep the order the user picked.
    const order = new Map(ids.map((x, i) => [String(x), i]));
    unis.sort((a, b) => order.get(idStr(a)) - order.get(idStr(b)));

    const common = (() => {
      const sets = unis.map((u) => new Set((byUni.get(idStr(u)) || []).map((o) => o.course.slug)));
      if (!sets.length) return [];
      const [first, ...rest] = sets;
      return offerings.filter((o) => o.course && first.has(o.course.slug) && rest.every((s) => s.has(o.course.slug)))
        .map((o) => ({ name: o.course.name, slug: o.course.slug }))
        .filter((c, i, a) => a.findIndex((x) => x.slug === c.slug) === i);
    })();

    return {
      course: course ? { name: course.name, slug: course.slug } : null,
      commonCourses: common,
      universities: unis.map((u) => {
        const list = byUni.get(idStr(u)) || [];
        const o = course ? list.find((x) => idStr(x.course) === idStr(course)) : null;
        return {
          _id: u._id, name: u.name, slug: u.slug, image: u.universityImage || "",
          approvals: (u.approvals || []).map((a) => a.name), rating: u.rating || 0, reviewsCount: u.reviewsCount || 0,
          establishedYear: u.establishedYear || null, location: u.location || {},
          emiFrom: u.emiOptions?.emiStartingFrom || "", examMode: u.examPattern?.mode || "",
          lmsFeatures: (u.lms?.features || []).slice(0, 6), highlights: (u.highlights?.points || []).slice(0, 6),
          courseCount: list.length,
          offering: o ? { offered: true, fees: feeView(o), duration: o.duration, mode: o.mode, eligibility: o.eligibility, specializations: (o.specializations || []).map((s) => s.name) } : course ? { offered: false } : null,
        };
      }),
    };
  },

  // ---------------------------------------------------------------- blog → links back
  async blogLinks(slug) {
    const b = await Blog.findOne({ slug }).select("related tags").lean();
    if (!b) throw new ApiError(404, "Blog not found");
    const r = b.related || {};
    const [courses, universities, specializations] = await Promise.all([
      Course.find({ _id: { $in: r.courses || [] }, ...PUBLISHED }).select("name slug category courseLogo").lean(),
      University.find({ _id: { $in: r.universities || [] }, ...PUBLISHED }).select("name slug universityImage").lean(),
      Specialization.find({ _id: { $in: r.specializations || [] }, ...PUBLISHED }).select("name slug course").populate("course", "name slug").lean(),
    ]);
    return {
      tags: b.tags || [],
      courses: courses.map((c) => ({ name: c.name, slug: c.slug, level: c.category || "", logo: c.courseLogo?.url || "", url: `/course/${c.slug}` })),
      universities: universities.map((u) => ({ name: u.name, slug: u.slug, image: u.universityImage || "", url: `/university/${u.slug}` })),
      specializations: specializations.filter((s) => s.course).map((s) => ({ name: `${s.course.name} in ${s.name}`, url: `/course/${s.course.slug}/${s.slug}` })),
    };
  },

  // ================================================================ ADMIN
  // Domains
  adminDomains: () => Domain.find().sort({ order: 1, name: 1 }).lean(),
  async saveDomain(id, body) {
    const doc = id ? await Domain.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }) : await Domain.create(body);
    if (!doc) throw new ApiError(404, "Domain not found");
    await invalidateCatalog();
    return doc;
  },
  async removeDomain(id) {
    const used = await Course.countDocuments({ domain: id });
    if (used) throw new ApiError(409, `${used} course(s) still use this domain — move them first`);
    await Domain.findByIdAndDelete(id);
    await invalidateCatalog();
  },

  /** Course → domain; its specializations follow (unless they have their own). */
  async setCourseDomain(courseId, domainId) {
    const prev = await Course.findById(courseId).select("domain").lean();
    if (!prev) throw new ApiError(404, "Course not found");
    if (domainId && !(await Domain.exists({ _id: domainId }))) throw new ApiError(404, "Domain not found");
    await Course.updateOne({ _id: courseId }, { $set: { domain: domainId || null } });
    await Specialization.updateMany({ course: courseId, $or: [{ domain: null }, { domain: prev.domain }] }, { $set: { domain: domainId || null } });
    await invalidateCatalog();
    return { _id: courseId, domain: domainId || null };
  },

  // Specializations
  async adminSpecializations(q) {
    const p = page({ limit: 25, ...q });
    const filter = {};
    if (q.course) filter.course = q.course;
    if (q.status) filter.status = q.status;
    if (q.q) filter.name = new RegExp(escapeRx(q.q.trim()), "i");
    const [rows, total] = await Promise.all([
      Specialization.find(filter).select("name slug course status order updatedAt shortDescription").populate("course", "name slug").sort({ updatedAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).lean(),
      Specialization.countDocuments(filter),
    ]);
    const counts = new Map((await Offering.aggregate([{ $match: { specializations: { $in: rows.map((r) => r._id) } } }, { $unwind: "$specializations" }, { $group: { _id: "$specializations", n: { $sum: 1 } } }])).map((c) => [idStr(c._id), c.n]));
    return { data: rows.map((r) => ({ ...r, universities: counts.get(idStr(r)) || 0 })), pagination: pagination(p, total) };
  },
  async getSpecialization(id) {
    const s = await Specialization.findById(id).populate("course", "name slug").lean();
    if (!s) throw new ApiError(404, "Specialization not found");
    s.universityIds = (await Offering.find({ specializations: s._id }).select("university").lean()).map((o) => o.university);
    return s;
  },
  async saveSpecialization(id, { universityIds, ...body }) {
    if (body.name && !body.slug) body.slug = normText(body.name).replace(/\s+/g, "-");
    if (body.course && !body.domain) body.domain = (await Course.findById(body.course).select("domain").lean())?.domain || null;
    let doc;
    try {
      doc = id ? await Specialization.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }) : await Specialization.create(body);
    } catch (e) {
      if (e?.code === 11000) throw new ApiError(409, "This course already has a specialization with that URL (slug)");
      throw e;
    }
    if (!doc) throw new ApiError(404, "Specialization not found");
    if (Array.isArray(universityIds)) {
      // Which universities teach it: add/remove this id on that course's offerings.
      await Offering.updateMany({ course: doc.course, university: { $in: universityIds.map(oid) } }, { $addToSet: { specializations: doc._id } });
      await Offering.updateMany({ course: doc.course, university: { $nin: universityIds.map(oid) } }, { $pull: { specializations: doc._id } });
      const { rebuildCourseSnapshot } = await import("./catalog.sync.js");
      await rebuildCourseSnapshot(doc.course);
    }
    await invalidateCatalog();
    return doc;
  },
  async removeSpecialization(id) {
    const doc = await Specialization.findByIdAndDelete(id);
    if (!doc) throw new ApiError(404, "Specialization not found");
    await Offering.updateMany({ specializations: doc._id }, { $pull: { specializations: doc._id } });
    await Blog.updateMany({ "related.specializations": doc._id }, { $pull: { "related.specializations": doc._id } });
    await invalidateCatalog();
  },

  // Offerings
  async adminOfferings(q) {
    const filter = {};
    if (q.course) filter.course = q.course;
    if (q.university) filter.university = q.university;
    return Offering.find(filter).populate("university", "name slug").populate("course", "name slug").populate("specializations", "name slug").sort({ displayOrder: 1, createdAt: 1 }).lean();
  },

  // Page builder content for course / university / specialization
  async getPage(kind, id) {
    const Model = { course: Course, university: University, specialization: Specialization }[kind];
    const doc = await Model.findById(id).select("name slug sections layout seo aliases status").lean();
    if (!doc) throw new ApiError(404, "Page not found");
    return doc;
  },
  async savePage(kind, id, body) {
    const Model = { course: Course, university: University, specialization: Specialization }[kind];
    const doc = await Model.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }).select("name slug sections layout seo aliases status");
    if (!doc) throw new ApiError(404, "Page not found");
    await invalidateCatalog();
    return doc;
  },

  // Blog links
  async saveBlogLinks(id, body) {
    const set = {};
    for (const k of ["courses", "universities", "specializations", "domains"]) if (body[k]) set[`related.${k}`] = body[k];
    if (body.tags) set.tags = body.tags;
    const doc = await Blog.findByIdAndUpdate(id, { $set: set }, { new: true }).select("title slug related tags");
    if (!doc) throw new ApiError(404, "Blog not found");
    await invalidateCatalog();
    return doc;
  },

  /** Admin pickers: every course/university/specialization/domain as {_id,name} in one call. */
  async pickers() {
    const [courses, universities, specializations, domains] = await Promise.all([
      Course.find().select("name slug domain category").sort({ name: 1 }).lean(),
      University.find().select("name slug").sort({ name: 1 }).lean(),
      Specialization.find().select("name slug course").populate("course", "name").sort({ name: 1 }).lean(),
      Domain.find().select("name slug").sort({ order: 1 }).lean(),
    ]);
    return {
      courses,
      universities,
      specializations: specializations.map((s) => ({ _id: s._id, name: s.name, slug: s.slug, course: s.course?._id, courseName: s.course?.name || "" })),
      domains,
    };
  },

  /** Health of the links, for the admin catalog screen. */
  async linkReport() {
    const [courses, noDomain, unis, offerings, specs, noUniSpecs, blogs, linkedBlogs, unlinkedUniCourses] = await Promise.all([
      Course.countDocuments(),
      Course.find({ $or: [{ domain: null }, { domain: { $exists: false } }] }).select("name slug").lean(),
      University.countDocuments(),
      Offering.countDocuments(),
      Specialization.countDocuments(),
      Specialization.countDocuments({ _id: { $nin: await Offering.distinct("specializations") } }),
      Blog.countDocuments(),
      Blog.countDocuments({ $or: [{ "related.courses.0": { $exists: true } }, { "related.universities.0": { $exists: true } }, { "related.specializations.0": { $exists: true } }] }),
      University.aggregate([{ $unwind: "$courses" }, { $match: { "courses.courseId": { $in: [null] } } }, { $group: { _id: "$courses.name", universities: { $push: "$name" }, n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
    ]);
    return {
      courses, universities: unis, offerings, specializations: specs, specializationsWithoutUniversity: noUniSpecs, blogs, blogsLinked: linkedBlogs,
      coursesWithoutDomain: noDomain,
      unlinkedUniversityCourses: unlinkedUniCourses.map((u) => ({ name: u._id, count: u.n, universities: u.universities.slice(0, 5) })),
    };
  },
};
