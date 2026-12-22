import Course from "../../../models/Admin/Course.js";
import University from "../../../models/Admin/University.js";
import Blog from "../../../models/Admin/blogModel.js";
import Domain from "../../../models/Catalog/Domain.js";
import Offering from "../../../models/Catalog/Offering.js";
import Specialization from "../../../models/Catalog/Specialization.js";
import { cache } from "../../common/services/cache.service.js";
import { longName, normText } from "./catalog.match.js";

// "B.Sc (Bachelor of Science)" → "B.Sc" — for titles like "B.Sc in Actuarial Science".
const shortCourse = (name = "") => String(name).replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

// One search over everything. The whole catalog is small (hundreds of rows), so it is
// loaded into one cached index and ranked in memory: fast, typo-tolerant, no Atlas Search.

const INDEX_TTL = 300;
export const TYPES = ["course", "university", "specialization", "blog", "domain"];
const TYPE_BOOST = { domain: 8, course: 6, university: 4, specialization: 2, blog: 0 };
const PUBLISHED = { status: { $ne: "draft" } };
const id = (v) => String(v?._id ?? v ?? "");

async function buildIndex() {
  const [domains, courses, universities, specs, blogs, offerCounts] = await Promise.all([
    Domain.find({ isActive: true }).select("name slug shortName keywords icon").sort({ order: 1 }).lean(),
    Course.find(PUBLISHED).select("name slug category duration domain aliases courseLogo specializations").lean(),
    University.find(PUBLISHED).select("name slug universityImage approvals aliases location rating").lean(),
    Specialization.find(PUBLISHED).select("name slug course domain aliases skills").populate("course", "name slug category").lean(),
    Blog.find().select("title slug category tags image createdAt related").sort({ createdAt: -1 }).lean(),
    Offering.aggregate([{ $match: { isActive: true } }, { $group: { _id: "$university", n: { $sum: 1 }, courses: { $addToSet: "$course" } } }]),
  ]);

  const domainById = new Map(domains.map((d) => [id(d), d]));
  const courseById = new Map(courses.map((c) => [id(c), c]));
  const offers = new Map(offerCounts.map((o) => [id(o._id), o]));
  const coursesPerDomain = {};
  for (const c of courses) if (c.domain) coursesPerDomain[id(c.domain)] = (coursesPerDomain[id(c.domain)] || 0) + 1;

  const entries = [];
  const push = ({ aliases = [], ...e }) =>
    entries.push({ ...e, t: normText(e.title), k: normText(e.keywords || ""), a: aliases.map(normText).filter(Boolean) });

  for (const d of domains)
    push({
      type: "domain", id: id(d), title: d.name, subtitle: `${coursesPerDomain[id(d)] || 0} courses`, url: `/explore/${d.slug}`,
      image: d.icon || "", domain: d.slug, keywords: [d.shortName, ...(d.keywords || [])].join(" "),
    });

  for (const c of courses) {
    const dom = domainById.get(id(c.domain));
    push({
      type: "course", id: id(c), title: c.name, subtitle: [c.category, c.duration, dom?.name].filter(Boolean).join(" · "),
      url: `/course/${c.slug}`, image: c.courseLogo?.url || "", domain: dom?.slug || "", level: c.category || "",
      keywords: [longName(c.name), ...(c.aliases || []), dom?.name, c.category].join(" "),
      aliases: [shortCourse(c.name), longName(c.name), ...(c.aliases || [])],
      popularity: 0,
    });
  }

  for (const u of universities) {
    const o = offers.get(id(u));
    const doms = [...new Set((o?.courses || []).map((cid) => domainById.get(id(courseById.get(id(cid))?.domain))?.slug).filter(Boolean))];
    const courseNames = (o?.courses || []).map((cid) => courseById.get(id(cid))?.name).filter(Boolean);
    push({
      type: "university", id: id(u), title: u.name,
      subtitle: [u.location?.city || u.location?.state, o?.n ? `${o.n} courses` : "", (u.approvals || []).slice(0, 3).map((a) => a.name).join(", ")].filter(Boolean).join(" · "),
      url: `/university/${u.slug}`, image: u.universityImage || "", domains: doms, aliases: u.aliases || [],
      keywords: [...(u.aliases || []), ...(u.approvals || []).map((a) => a.name), u.location?.city, u.location?.state, ...courseNames].join(" "),
      popularity: o?.n || 0,
    });
  }

  for (const s of specs) {
    if (!s.course) continue;
    const dom = domainById.get(id(s.domain || courseById.get(id(s.course))?.domain));
    push({
      type: "specialization", id: id(s), title: `${shortCourse(s.course.name)} in ${s.name}`, subtitle: [s.course.category, dom?.name].filter(Boolean).join(" · "),
      url: `/course/${s.course.slug}/${s.slug}`, domain: dom?.slug || "", level: s.course.category || "",
      keywords: [s.name, ...(s.aliases || []), ...(s.skills || []), longName(s.course.name)].join(" "),
      nameOnly: normText(s.name), aliases: s.aliases || [],
    });
  }

  for (const b of blogs) {
    const doms = (b.related?.domains || []).map((d) => domainById.get(id(d))?.slug).filter(Boolean);
    for (const cid of b.related?.courses || []) {
      const slug = domainById.get(id(courseById.get(id(cid))?.domain))?.slug;
      if (slug) doms.push(slug);
    }
    push({
      type: "blog", id: id(b), title: b.title, subtitle: b.category || "", url: `/blog/${b.slug}`, image: b.image?.url || "",
      domains: [...new Set(doms)], keywords: [b.category, ...(b.tags || [])].join(" "), date: b.createdAt,
    });
  }
  return entries;
}

export const getIndex = () => cache.wrap("catalog:search-index", INDEX_TTL, buildIndex);

// Levenshtein distance ≤ 1 (one typo), cheap check.
const oneTypo = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

const score = (e, q, tokens) => {
  const t = e.t;
  const name = e.nameOnly || t;
  let s = 0;
  if (t === q || name === q) s = 100;
  else if (e.a?.includes(q)) s = 95; // "mba" = alias of "Online MBA"
  else if (t.startsWith(q) || name.startsWith(q)) s = 85;
  else if (` ${t}`.includes(` ${q}`)) s = 70;
  else if (t.includes(q)) s = 55;
  else {
    const hay = `${t} ${e.k}`;
    const words = hay.split(" ");
    let found = 0, typo = 0;
    for (const tok of tokens) {
      if (words.some((w) => w.startsWith(tok))) found++;
      else if (tok.length >= 4 && words.some((w) => oneTypo(w, tok))) typo++;
      else if (hay.includes(tok)) found += 0.5;
    }
    const all = found + typo;
    if (all >= tokens.length) s = typo ? 30 : 42;
    else if (tokens.length > 2 && all >= tokens.length - 1) s = 20;
  }
  if (!s) return 0;
  const shortBonus = Math.max(0, 20 - Math.max(0, t.length - q.length)) / 5; // closer length = better match
  return s + (TYPE_BOOST[e.type] || 0) + Math.min(e.popularity || 0, 20) / 4 + shortBonus;
};

const inDomain = (e, domain) => !domain || e.domain === domain || (e.domains || []).includes(domain);

const view = ({ t, k, a, nameOnly, popularity, ...e }) => e;

/**
 * search({ q, type, domain, limit }) → { query, total, counts, results, groups }
 * results: ranked, all types mixed. groups: the same split by type (for tabs).
 */
export async function search({ q = "", type, domain, limit = 20, perGroup = 6 } = {}) {
  const index = await getIndex();
  const nq = normText(q);
  const tokens = nq.split(" ").filter(Boolean);
  let hits;
  if (!nq) {
    // No text: browse (by domain), most popular first.
    // Browsing (by domain): courses first, then universities by how much they offer, then the rest.
    const ORDER = { domain: 5000, course: 4000, university: 3000, specialization: 2000, blog: 1000 };
    hits = index.filter((e) => e.type !== "blog" || domain).map((e) => ({ e, s: ORDER[e.type] + (e.popularity || 0) }));
  } else {
    hits = index.map((e) => ({ e, s: score(e, nq, tokens) })).filter((h) => h.s > 0);
  }
  hits = hits.filter((h) => inDomain(h.e, domain)).sort((a, b) => b.s - a.s || a.e.title.localeCompare(b.e.title));

  const counts = Object.fromEntries(TYPES.map((t) => [t, 0]));
  const groups = Object.fromEntries(TYPES.map((t) => [t, []]));
  for (const { e } of hits) {
    counts[e.type]++;
    if (groups[e.type].length < perGroup) groups[e.type].push(view(e));
  }
  const pool = type ? hits.filter((h) => h.e.type === type) : hits;
  return {
    query: q,
    total: hits.length,
    counts,
    results: pool.slice(0, limit).map((h) => view(h.e)),
    groups,
  };
}

/** Typeahead for the header search box: a few of each, best first. */
export async function suggest({ q = "", domain, limit = 8 } = {}) {
  const { results, counts } = await search({ q, domain, limit: 40 });
  const perType = {};
  const out = [];
  for (const r of results) {
    perType[r.type] = (perType[r.type] || 0) + 1;
    if (perType[r.type] <= 4) out.push(r);
    if (out.length >= limit) break;
  }
  return { query: q, counts, results: out };
}
