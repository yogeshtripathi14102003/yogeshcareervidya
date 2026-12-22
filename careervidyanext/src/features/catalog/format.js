// Display helpers for catalog data.

/** 150000 → "₹1.5 L", 45000 → "₹45K", 1490000 → "₹14.9 L". */
export const shortInr = (n) => {
  if (n == null || !Number.isFinite(+n)) return "";
  const v = +n;
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(2)} L`;
  if (v >= 1e3) return `₹${+(v / 1e3).toFixed(1)}K`;
  return `₹${v}`;
};

/** Fee for a card: the admin's text if short, else the parsed range ("₹1.5 L – ₹2.4 L"). */
export const feeLabel = (fees) => {
  if (!fees) return "";
  const text = (fees.total || "").trim();
  if (text && text.length <= 28) return text;
  if (fees.amount != null) return fees.amountMax && fees.amountMax !== fees.amount ? `${shortInr(fees.amount)} – ${shortInr(fees.amountMax)}` : shortInr(fees.amount);
  return text;
};

/** "B.Sc (Bachelor of Science)" → "B.Sc". */
export const shortCourse = (name = "") => String(name).replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

export const TYPE_LABEL = { course: "Course", university: "University", specialization: "Specialization", blog: "Article", domain: "Domain" };
