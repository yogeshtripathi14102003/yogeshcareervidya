import slugify from "slugify";

// Small pure helpers shared by search, sync and the migration script.

/** "B.Tech (Bachelors of Technology)" → "btech"; "Online MBA" → "mba". Keeps "for working professionals". */
export const normCourse = (name = "") =>
  String(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b([a-z])\.\s*/g, "$1") // "M. Pharma" / "B.Sc" → "mpharma" / "bsc"
    .replace(/\b(online|degree|programme|program|course)\b/g, " ")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\b([bm])pharma\b/g, "$1pharm") // "B.Pharma" = "B.Pharm"
    .replace(/\s+/g, " ")
    .trim();

/** The words inside brackets: "BBA (Bachelor of Business Administration)" → "bachelor of business administration". */
export const longName = (name = "") => {
  const m = String(name).match(/\(([^)]+)\)/);
  return m ? m[1].toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim() : "";
};

/** Text for searching: lower case, no dots/punctuation ("B.Sc" and "bsc" match). */
export const normText = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[.'’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const toSlug = (s = "") => slugify(String(s), { lower: true, strict: true, trim: true });

/** Display name cleanup: trims and collapses spaces ("  Finance  Management " → "Finance Management"). */
export const cleanName = (s = "") => String(s).replace(/\s+/g, " ").trim();

const UNIT = { lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, l: 1e5, k: 1e3, thousand: 1e3, cr: 1e7, crore: 1e7 };

/**
 * Rupee range from what admins type: "₹1,50,000", "INR 80,000/-", "1.5 Lakh",
 * "₹6.95 – ₹9.50 L" (the unit covers both), "₹2,720 – ₹40,000". Numbers that are
 * durations ("2-year", "4 semesters") are ignored. Returns { min, max } or null.
 */
export const parseFeeRange = (raw) => {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) && raw > 0 ? { min: raw, max: raw } : null;
  const s = String(raw).toLowerCase().replace(/,/g, "");
  const re = /(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|l|k|thousand|crore|cr)?(?![a-z])(?!\s*-?\s*(?:years?|yrs?|months?|semesters?|sem\b|days?|%))/g;
  const found = [];
  for (const m of s.matchAll(re)) found.push({ n: parseFloat(m[1]), unit: m[2] || "" });
  if (!found.length) return null;
  // A unit written once at the end applies to the numbers before it ("6.95 – 9.50 L").
  const lastUnit = [...found].reverse().find((f) => f.unit)?.unit || "";
  const values = found
    .map((f) => f.n * (UNIT[f.unit || lastUnit] || 1))
    .filter((v) => v >= 500 && v < 1e9); // bare "2", "5" are counts, not fees
  if (!values.length) return null;
  return { min: Math.round(Math.min(...values)), max: Math.round(Math.max(...values)) };
};

/** Lowest rupee amount in a fee text (see parseFeeRange). */
export const parseAmount = (raw) => parseFeeRange(raw)?.min ?? null;

/**
 * Finds the Course a free-text name refers to. `courses` = [{_id, name, slug, aliases}].
 * Returns the course or null (never guesses between two equally good matches).
 */
export const makeCourseResolver = (courses) => {
  const index = new Map();
  const add = (key, c) => {
    if (!key) return;
    const prev = index.get(key);
    index.set(key, prev && String(prev._id) !== String(c._id) ? "AMBIGUOUS" : c);
  };
  for (const c of courses) {
    add(normCourse(c.name), c);
    add(longName(c.name), c);
    add(normCourse(c.slug?.replace(/-/g, " ")), c);
    for (const a of c.aliases || []) add(normCourse(a), c);
  }
  return (name) => {
    for (const key of [normCourse(name), longName(name)]) {
      const hit = key && index.get(key);
      if (hit && hit !== "AMBIGUOUS") return hit;
    }
    return null;
  };
};

/** Which domain a course belongs to, from its name (used once by the migration; admins can change it). */
export const DOMAIN_RULES = [
  { slug: "management", name: "Management", match: /\b(mba|bba|pgdm|mms|bms|management|business)\b/ },
  { slug: "computer-applications", name: "Computer Applications & IT", match: /\b(mca|bca|computer|data science|it)\b/ },
  { slug: "engineering", name: "Engineering & Technology", match: /\b(btech|mtech|engineering|technology|adis|industrial safety)\b/ },
  { slug: "commerce", name: "Commerce & Finance", match: /\b(bcom|mcom|commerce|finance|accounting)\b/ },
  { slug: "science", name: "Science", match: /\b(bsc|msc|science)\b/ },
  { slug: "arts-humanities", name: "Arts & Humanities", match: /\b(ba|ma|mphil|arts|philosophy|humanities)\b/ },
  { slug: "law", name: "Law", match: /\b(llb|llm|law|laws)\b/ },
  { slug: "education", name: "Education", match: /\b(bed|med|education)\b/ },
  { slug: "pharmacy", name: "Pharmacy & Health", match: /\b(bpharma|mpharma|bpharm|mpharm|pharmacy|pharma)\b/ },
];

export const domainSlugFor = (courseName) => {
  const n = `${normCourse(courseName)} ${longName(courseName)}`;
  return DOMAIN_RULES.find((r) => r.match.test(n))?.slug || null;
};

/** "UG" | "PG" | "Diploma" etc. from a course category (already stored on Course.category). */
export const levelOf = (course) => course?.category || "";
