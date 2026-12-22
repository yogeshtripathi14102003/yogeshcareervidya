// Built-in blocks of each page type, in their default order. The admin page builder
// lists these so a page's layout can hide them and place custom sections between them.
// Keys must match what the page components render (course page ids, etc.).
export const PAGE_BLOCKS = {
  course: [
    { key: "overview", label: "Overview" },
    { key: "why-choose", label: "Why choose" },
    { key: "universities", label: "Universities (with filters)" },
    { key: "key-highlights", label: "Key highlights" },
    { key: "admission", label: "Admission process" },
    { key: "syllabus", label: "Syllabus" },
    { key: "specializations", label: "Specializations" },
    { key: "offered-courses", label: "Programs offered" },
    { key: "benefits", label: "CareerVidya benefits" },
    { key: "eligibility", label: "Eligibility" },
    { key: "fees", label: "Fee structure" },
    { key: "worth-it", label: "Is it worth it" },
    { key: "jobs", label: "Jobs" },
    { key: "recruiters", label: "Top recruiters" },
    { key: "placement", label: "Placement support" },
    { key: "testimonials", label: "Testimonials" },
    { key: "faq", label: "FAQs" },
    { key: "coupons", label: "Coupons" },
    { key: "blogs", label: "Related articles" },
    { key: "similar", label: "Similar courses" },
  ],
  university: [
    { key: "overview", label: "Overview" },
    { key: "certificate", label: "Certificate" },
    { key: "courses", label: "Courses & fees" },
    { key: "key-highlight", label: "Key highlights" },
    { key: "career-benefits", label: "CareerVidya benefits" },
    { key: "approval", label: "Approvals" },
    { key: "fee-structure", label: "Fee structure" },
    { key: "coupons", label: "Coupons" },
    { key: "emi-options", label: "EMI options" },
    { key: "eligibility", label: "Eligibility" },
    { key: "lms", label: "Learning platform (LMS)" },
    { key: "exam-pattern", label: "Exam pattern" },
    { key: "admission-process", label: "Admission process" },
    { key: "placement", label: "Placement & facts" },
    { key: "faq", label: "FAQs" },
    { key: "blogs", label: "Related articles" },
    { key: "similar", label: "Similar universities" },
  ],
  specialization: [
    { key: "overview", label: "About" },
    { key: "careers", label: "Career options & salary" },
    { key: "skills", label: "Skills" },
    { key: "universities", label: "Universities (with filters)" },
    { key: "coupons", label: "Coupons" },
    { key: "others", label: "Other specializations" },
    { key: "blogs", label: "Related articles" },
    { key: "faqs", label: "FAQs" },
  ],
};

/**
 * For fixed-layout pages (course, university): which custom sections go after which
 * built-in block, from the saved layout. Sections not placed go after `fallback`.
 */
export function slotSections(sections = [], layout = [], fallback = "end") {
  const byId = new Map(sections.map((s) => [s.id, s]));
  const slots = {};
  const placed = new Set();
  let prev = "start";
  for (const l of layout) {
    if (byId.has(l.key)) {
      placed.add(l.key);
      if (l.visible !== false && byId.get(l.key).visible !== false) (slots[prev] ||= []).push(byId.get(l.key));
    } else prev = l.key;
  }
  for (const s of sections) if (!placed.has(s.id) && s.visible !== false) (slots[fallback] ||= []).push(s);
  return slots;
}

export const hiddenBlocks = (layout = []) => new Set(layout.filter((l) => l.visible === false).map((l) => l.key));
