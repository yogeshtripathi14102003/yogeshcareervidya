// Answer choices of the "Suggest me a university" questionnaire. One source for the
// website form (sent by GET /suggest/options), validation, the CRM and the recommendations.
// Degrees are NOT listed here: they come from the levels (category) of published courses.

/** How a course level (Course.category) is shown as a degree card. Unknown levels show as-is. */
export const DEGREE_LABELS = {
  pg: { label: "PG Courses", hint: "After graduation", order: 1 },
  executive: { label: "Executive Education", hint: "Working professionals & CXOs", order: 2 },
  doctorate: { label: "Doctorate / Ph.D.", hint: "After UG + work experience", order: 3 },
  phd: { label: "Doctorate / Ph.D.", hint: "After UG + work experience", order: 3 },
  ai: { label: "Gen AI / Agentic AI", hint: "Future-proof career", order: 4 },
  ug: { label: "UG Courses", hint: "After 12th", order: 5 },
  engineering: { label: "Engineering", hint: "Flexible timings", order: 6 },
  abroad: { label: "Study Abroad", hint: "Pathway / hybrid mode", order: 7 },
  diploma: { label: "Diploma", hint: "Skill-focused programmes", order: 8 },
  certificate: { label: "Skilling & Certificate", hint: "After 10th & 12th", order: 9 },
};
export const degreeKey = (category = "") => String(category).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "other";
export const degreeView = (category) => {
  const key = degreeKey(category);
  const known = DEGREE_LABELS[key] || DEGREE_LABELS[key.split("-")[0]];
  return { key, label: known?.label || String(category).trim() || "Other", hint: known?.hint || "", order: known?.order ?? 50 };
};

const opt = (key, label, extra = {}) => ({ key, label, ...extra });

export const BUDGETS = [
  opt("lt-1l", "Less than ₹1 Lakh", { min: 0, max: 100000 }),
  opt("1l-2.5l", "₹1 Lakh – ₹2.5 Lakh", { min: 100000, max: 250000 }),
  opt("2.5l-4.2l", "₹2.5 Lakh – ₹4.2 Lakh", { min: 250000, max: 420000 }),
  opt("4.2l-6l", "₹4.2 Lakh – ₹6 Lakh", { min: 420000, max: 600000 }),
  opt("6l-plus", "₹6 Lakh+", { min: 600000, max: null }),
];

export const CURRENT_SALARIES = [
  opt("20k-35k", "₹20,000 – ₹35,000/month"),
  opt("35k-75k", "₹35,000 – ₹75,000/month"),
  opt("75k-1.5l", "₹75,000 – ₹1.5 Lakh/month"),
  opt("1.5l-plus", "₹1.5 Lakh+/month"),
];

/** Target salary for working students. */
export const TARGET_SALARIES = [
  opt("75k-1l", "₹75,000 – ₹1 Lakh/month"),
  opt("1l-2.5l", "₹1 Lakh – ₹2.5 Lakh/month"),
  opt("2.5l-5l", "₹2.5 Lakh – ₹5 Lakh/month"),
  opt("5l-plus", "₹5 Lakh+/month"),
];

/** Expected salary after the course, for students who are not working yet. */
export const EXPECTED_SALARIES = [
  opt("15k-25k", "₹15,000 – ₹25,000/month"),
  opt("25k-50k", "₹25,000 – ₹50,000/month"),
  opt("50k-1l", "₹50,000 – ₹1 Lakh/month"),
  opt("1l-plus", "₹1 Lakh+/month"),
];

export const SCORES = [
  opt("lt-50", "Less than 50%", { min: 0, max: 49.99 }),
  opt("50-55", "50% – 55%", { min: 50, max: 55 }),
  opt("55-70", "55% – 70%", { min: 55, max: 70 }),
  opt("gt-70", "More than 70%", { min: 70, max: 100 }),
];

export const EXPERIENCE = [
  opt("none", "Not working right now"),
  opt("lt-3", "Less than 3 years"),
  opt("3-5", "3 – 5 years"),
  opt("5-7", "5 – 7 years"),
  opt("7-plus", "7 years+"),
];

const keys = (list) => list.map((o) => o.key);
export const KEYS = {
  budget: keys(BUDGETS),
  currentSalary: keys(CURRENT_SALARIES),
  targetSalary: [...keys(TARGET_SALARIES), ...keys(EXPECTED_SALARIES)],
  score: keys(SCORES),
  experience: keys(EXPERIENCE),
};
export const pick = (list, key) => list.find((o) => o.key === key) || null;
export const QUESTIONS = {
  budgets: BUDGETS,
  currentSalaries: CURRENT_SALARIES,
  targetSalaries: TARGET_SALARIES,
  expectedSalaries: EXPECTED_SALARIES,
  scores: SCORES,
  experience: EXPERIENCE.filter((o) => o.key !== "none"),
};
