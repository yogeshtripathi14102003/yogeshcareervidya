// One-time (re-runnable) link-up of the existing catalog data:
//   domains → courses get a domain → specializations become records → every
//   university's course list becomes Offerings → blogs get linked by title.
//
//   npm run catalog:migrate            # dry run: prints what it would do, writes nothing
//   npm run catalog:migrate -- --apply # does it
//
// Uses the env file of APP_ENV like the server (so it refuses the live DB on a laptop).
import mongoose from "mongoose";
import { env } from "../src/config/env.js";
import Course from "../models/Admin/Course.js";
import University from "../models/Admin/University.js";
import Blog from "../models/Admin/blogModel.js";
import Domain from "../models/Catalog/Domain.js";
import Offering from "../models/Catalog/Offering.js";
import Specialization from "../models/Catalog/Specialization.js";
import {
  DOMAIN_RULES, parseFeeRange, cleanName, domainSlugFor, longName, makeCourseResolver, normCourse, toSlug,
} from "../src/modules/catalog/catalog.match.js";
import {
  rebuildCourseSnapshot, rebuildUniversityCourses, syncFromCourseUniversities, syncFromUniversity,
} from "../src/modules/catalog/catalog.sync.js";

const APPLY = process.argv.includes("--apply");

const stripCoursePrefix = (name, courseName) => {
  const words = name.split(" ");
  for (const k of [3, 2, 1]) {
    if (words.length <= k) continue;
    if (normCourse(words.slice(0, k).join(" ")) !== normCourse(courseName)) continue;
    const rest = words.slice(k).join(" ").replace(/^in\s+/i, "");
    if (rest.length > 1) return cleanName(rest);
  }
  return name;
};
const log = (...a) => console.log(...a);
const id = (v) => String(v?._id ?? v ?? "");

if (env.db.kind === "atlas" && env.APP_ENV !== "production") {
  console.error("Refusing to run on Atlas outside production.");
  process.exit(1);
}
if (env.db.kind === "atlas") {
  // Network fix for Atlas SRV lookups on some machines (same as db-copy).
  (await import("node:dns")).setServers(["8.8.8.8", "1.1.1.1"]);
}
await mongoose.connect(env.MONGODB);
log(`${APPLY ? "APPLY" : "DRY RUN"} on ${env.APP_ENV}: ${env.db.label}\n`);

// 1) Domains ---------------------------------------------------------------
const domainIds = {};
for (const [i, r] of DOMAIN_RULES.entries()) {
  const existing = await Domain.findOne({ slug: r.slug }).lean();
  if (existing) domainIds[r.slug] = existing._id;
  else if (APPLY) domainIds[r.slug] = (await Domain.create({ name: r.name, slug: r.slug, order: i + 1 }))._id;
  else domainIds[r.slug] = `new:${r.slug}`;
}
log(`Domains: ${DOMAIN_RULES.length} (${Object.values(domainIds).filter((v) => String(v).startsWith("new:")).length} new)`);

// 2) Course → domain + aliases ---------------------------------------------
const courses = await Course.find().lean();
const validDomains = new Set(Object.values(domainIds).map(id));
const noDomain = [];
for (const c of courses) {
  const set = {};
  if (!c.domain || !validDomains.has(id(c.domain))) {
    c.domain = null;
    const slug = domainSlugFor(c.name);
    if (slug) set.domain = c.domain = domainIds[slug];
    else noDomain.push(c.name);
  }
  if (!c.aliases?.length) {
    const short = cleanName(c.name.replace(/\([^)]*\)/g, ""));
    const aliases = [...new Set([short, short.replace(/^online\s+/i, ""), longName(c.name)].filter((a) => a && a.toLowerCase() !== c.name.toLowerCase()))];
    if (aliases.length) set.aliases = aliases;
  }
  if (APPLY && Object.keys(set).length) await Course.updateOne({ _id: c._id }, { $set: set });
}
log(`Courses: ${courses.length}; no domain rule for: ${noDomain.join(", ") || "none"}`);

// 3) Specializations -------------------------------------------------------
let specNew = 0, specKept = 0;
for (const c of courses) {
  const details = new Map((c.specializationDetails || []).filter((d) => d?.name).map((d) => [toSlug(cleanName(d.name)), d]));
  const names = [...(c.specializations || []), ...(c.specializationDetails || []).map((d) => d?.name)].map(cleanName)
    // "MA in English" / "B.Sc Actuarial Science" under that course → "English" / "Actuarial Science"
    .map((n) => stripCoursePrefix(n, c.name))
    .filter((n) => n.length > 1);
  const seen = new Set();
  for (const [i, name] of names.entries()) {
    const slug = toSlug(name);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const exists = await Specialization.exists({ course: c._id, slug });
    if (exists) { specKept++; continue; }
    specNew++;
    if (!APPLY) continue;
    const d = details.get(slug);
    const slugD = domainSlugFor(c.name);
    await Specialization.create({
      course: c._id, slug, name, order: i,
      domain: c.domain || (slugD && domainIds[slugD]) || null,
      shortDescription: d?.description ? String(d.description).slice(0, 380) : "",
      description: d?.description || "",
      careerRoles: (d?.careerRoles || []).filter((r) => r?.role).map((r) => ({ role: r.role, salary: r.salary || "" })),
    });
  }
}
log(`Specializations: ${specNew} new, ${specKept} already there`);

// 4) Offerings -------------------------------------------------------------
const resolve = makeCourseResolver(courses.map((c) => ({ _id: c._id, name: c.name, slug: c.slug, aliases: c.aliases })));
const unis = await University.find().select("name courses").lean();
const unmatched = {};
let links = 0;
for (const u of unis) for (const e of u.courses || []) {
  const hit = (e.courseId && courses.find((c) => id(c) === id(e.courseId))) || resolve(e.name);
  if (hit) links++;
  else unmatched[e.name] = (unmatched[e.name] || 0) + 1;
}
const fromCourses = courses.filter((c) => c.universities?.length);
log(`Offerings: ${links} university→course links matched, ${Object.values(unmatched).reduce((a, b) => a + b, 0)} not matched`);
log(`  from course pages too: ${fromCourses.reduce((a, c) => a + c.universities.length, 0)} links on ${fromCourses.length} courses`);
if (Object.keys(unmatched).length) {
  log("  Not matched (no course record with that name — add the course or rename in the university form):");
  for (const [n, k] of Object.entries(unmatched).sort((a, b) => b[1] - a[1])) log(`    ${k}× ${n}`);
}
// sample of matches, to eyeball
const sample = {};
for (const u of unis) for (const e of u.courses || []) {
  const hit = resolve(e.name);
  if (hit && normCourse(e.name) !== normCourse(hit.name)) sample[`${e.name} → ${hit.name}`] = 1;
}
if (Object.keys(sample).length) log("  Matched by a different spelling:\n    " + Object.keys(sample).slice(0, 40).join("\n    "));

if (APPLY) {
  // Course pages first (they carry fees/specializations), then university lists.
  for (const c of fromCourses) {
    const existing = await Offering.find({ course: c._id }).select("university").lean();
    const keep = new Set(existing.map((o) => id(o.university)));
    const list = [...c.universities];
    // syncFromCourseUniversities replaces the course's list, so keep earlier links too.
    for (const uid of keep) if (!list.some((x) => id(x.universityId) === uid)) list.push({ universityId: uid });
    await syncFromCourseUniversities(c._id, list);
  }
  for (const u of unis) await syncFromUniversity(u._id);
}

// 4b) Fee numbers (for filters/sort) from the fee text ----------------------
if (APPLY) {
  let n = 0;
  for (const o of await Offering.find().select("fees").lean()) {
    const r = parseFeeRange(o.fees?.total);
    if ((o.fees?.amount ?? null) !== (r?.min ?? null) || (o.fees?.amountMax ?? null) !== (r?.max ?? null)) {
      await Offering.updateOne({ _id: o._id }, { $set: { "fees.amount": r?.min ?? null, "fees.amountMax": r?.max ?? null } });
      n++;
    }
  }
  log(`Fees re-read: ${n} offerings updated`);
}

// 5) Blogs → related courses / universities by title ------------------------
const blogs = await Blog.find().select("title tags related").lean();
const courseWords = courses
  .map((c) => ({ c, words: [...new Set([cleanName(c.name.replace(/\([^)]*\)/g, "")).replace(/^online\s+/i, ""), longName(c.name)].filter((w) => w && w.length > 2))] }))
  // exact-name courses win ("Online MBA" before "1 Year Online MBA")
  .sort((a, b) => a.c.name.length - b.c.name.length);
const uniWords = (await University.find().select("name").lean()).map((u) => ({ u, word: u.name.replace(/\b(online|university)\b/gi, "").trim() }));
const rx = (w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\./g, "\\.?")}([^a-z]|$)`, "i");
let blogLinked = 0;
for (const b of blogs) {
  if (b.related?.courses?.length || b.related?.universities?.length) continue;
  const text = `${b.title} ${(b.tags || []).join(" ")}`;
  const cs = [];
  for (const { c, words } of courseWords) if (words.some((w) => rx(w).test(text)) && !cs.some((x) => normCourse(x.name) === normCourse(c.name))) cs.push(c);
  const us = uniWords.filter(({ word }) => word.length > 3 && rx(word).test(b.title)).map(({ u }) => u);
  if (!cs.length && !us.length) continue;
  blogLinked++;
  log(`  blog "${b.title.slice(0, 60)}" → ${[...cs.map((c) => c.name), ...us.map((u) => u.name)].join(", ")}`);
  if (APPLY) {
    const doms = [...new Set(cs.map((c) => domainSlugFor(c.name)).filter(Boolean).map((s) => id(domainIds[s])))];
    await Blog.updateOne({ _id: b._id }, { $set: { "related.courses": cs.map((c) => c._id), "related.universities": us.map((u) => u._id), "related.domains": doms } });
  }
}
log(`Blogs: ${blogLinked}/${blogs.length} would be linked`);

if (APPLY) {
  for (const c of courses) await rebuildCourseSnapshot(c._id);
  for (const u of unis) await rebuildUniversityCourses(u._id);
  const n = await Offering.countDocuments();
  log(`\nDone. Offerings in DB: ${n}. Specializations: ${await Specialization.countDocuments()}.`);
}
await mongoose.disconnect();
