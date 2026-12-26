// Pure money maths for the EMI & ROI calculator (no React, easy to test).

/** Monthly EMI on a reducing-balance loan. rate = yearly % (0 = no-cost EMI). */
export function emi(principal, ratePct, months) {
  const P = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Math.round(Number(months) || 1));
  const r = (Number(ratePct) || 0) / 12 / 100;
  if (!P) return 0;
  if (!r) return P / n;
  const f = Math.pow(1 + r, n);
  return (P * r * f) / (f - 1);
}

/** Year-by-year repayment schedule: [{ year, paid, principal, interest, balance }]. */
export function schedule(principal, ratePct, months) {
  const n = Math.max(1, Math.round(Number(months) || 1));
  const r = (Number(ratePct) || 0) / 12 / 100;
  const m = emi(principal, ratePct, n);
  let bal = Math.max(0, Number(principal) || 0);
  const years = [];
  for (let i = 1; i <= n; i++) {
    const interest = bal * r;
    const princ = Math.min(bal, m - interest);
    bal = Math.max(0, bal - princ);
    const y = Math.ceil(i / 12) - 1;
    years[y] ||= { year: y + 1, months: 0, paid: 0, principal: 0, interest: 0, balance: 0 };
    Object.assign(years[y], {
      months: years[y].months + 1,
      paid: years[y].paid + princ + interest,
      principal: years[y].principal + princ,
      interest: years[y].interest + interest,
      balance: bal,
    });
  }
  return years;
}

/**
 * Course duration text → months. "2 Years" → 24, "18 Months" → 18,
 * "4 Semesters" → 24, "1-2 years" → 12 (shortest). Unknown → fallback.
 */
export function durationMonths(text, fallback = 24) {
  const m = String(text || "").toLowerCase().match(/(\d+(?:\.\d+)?)\s*(?:(?:-|–|to)\s*\d+(?:\.\d+)?\s*)?(years?|yrs?|months?|mon|mths?|semesters?|sems?)/);
  if (!m) return fallback;
  const n = parseFloat(m[1]);
  const unit = m[2];
  const months = unit.startsWith("y") ? n * 12 : unit.startsWith("s") ? n * 6 : n;
  return months >= 1 && months <= 120 ? Math.round(months) : fallback;
}

/** Return on investment from a salary rise. Salaries are yearly, in rupees. */
export function roi({ cost, currentSalary, expectedSalary, years = 5 }) {
  const c = Math.max(0, Number(cost) || 0);
  const gainPerYear = Math.max(0, (Number(expectedSalary) || 0) - (Number(currentSalary) || 0));
  if (!c || !gainPerYear) return null;
  const gain = gainPerYear * years;
  return {
    gainPerYear,
    paybackMonths: Math.ceil(c / (gainPerYear / 12)),
    gain,
    net: gain - c,
    pct: ((gain - c) / c) * 100,
    multiple: gain / c,
    years,
  };
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
/** ₹1,23,456 */
export const rupees = (n) => `₹${inr.format(Math.round(Number(n) || 0))}`;
/** 14 months → "1 yr 2 mo" */
export const monthsLabel = (m) => {
  const y = Math.floor(m / 12);
  const r = m % 12;
  return [y && `${y} yr`, r && `${r} mo`].filter(Boolean).join(" ") || "0 mo";
};
