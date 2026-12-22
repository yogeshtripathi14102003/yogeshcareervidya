import { z, objectId, idParam, optional, text } from "../../common/utils/zod.js";
import { sanitizeRichText } from "../../../utilities/sanitizeRichText.js";
import { TYPES } from "./catalog.search.js";

export { idParam };

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(120);
const html = (max = 50000) => z.string().max(max).transform(sanitizeRichText);
const url = z.string().trim().max(1000).refine((s) => !s || /^(https?:\/\/|\/)/i.test(s), "Must be a link starting with https:// or /");
const strList = (max = 100, len = 300) => z.array(text(len)).max(max);
const ids = z.array(objectId).max(500);

// ---------------------------------------------------------------- public
const num = z.coerce.number().min(0).max(1e9);
export const searchQuery = z.object({
  q: optional(text(120)),
  type: optional(z.enum(TYPES)),
  domain: optional(slug),
  limit: optional(z.coerce.number().int().min(1).max(50)),
});
export const listCoursesQuery = z.object({
  domain: optional(slug), level: optional(text(30)), q: optional(text(100)), university: optional(slug),
  sort: optional(z.enum(["name", "default"])),
  page: optional(z.coerce.number().int().min(1)), limit: optional(z.coerce.number().int().min(1).max(60)),
});
export const listUniversitiesQuery = z.object({
  course: optional(slug), specialization: optional(slug), domain: optional(slug),
  mode: optional(text(30)), approval: optional(text(40)), state: optional(text(60)), q: optional(text(100)),
  feeMin: optional(num), feeMax: optional(num),
  sort: optional(z.enum(["popular", "fees-asc", "fees-desc", "rating", "name"])),
  page: optional(z.coerce.number().int().min(1)), limit: optional(z.coerce.number().int().min(1).max(60)),
});
export const listSpecializationsQuery = z.object({
  course: optional(slug), domain: optional(slug), q: optional(text(100)),
  page: optional(z.coerce.number().int().min(1)), limit: optional(z.coerce.number().int().min(1).max(100)),
});
export const slugParam = z.object({ slug });
export const specParams = z.object({ course: slug, slug });
export const compareQuery = z.object({
  ids: z
    .string({ error: "University IDs are required" })
    .transform((s) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))])
    .pipe(z.array(objectId).min(2, "Select at least 2 universities to compare").max(4, "You can compare up to 4 universities")),
  course: optional(slug),
});

// ---------------------------------------------------------------- page builder
const item = z.object({ title: optional(text(200)), text: optional(html(5000)), image: optional(url), link: optional(url) });
const SECTION_DATA = {
  richText: z.object({ html: html() }),
  list: z.object({ items: strList(60, 500), style: optional(z.enum(["check", "bullet", "number"])) }),
  cards: z.object({ items: z.array(item).max(30), columns: optional(z.coerce.number().int().min(1).max(4)) }),
  table: z.object({ columns: strList(8, 120).min(1, "Add at least one column"), rows: z.array(strList(8, 500)).max(100) }),
  faq: z.object({ items: z.array(z.object({ q: text(300).min(1, "Question is required"), a: html(5000) })).max(50) }),
  steps: z.object({ items: z.array(z.object({ title: text(200), text: optional(html(3000)) })).max(20) }),
  stats: z.object({ items: z.array(z.object({ label: text(80), value: text(40) })).max(12) }),
  imageText: z.object({ image: optional(url), html: html(20000), imagePosition: optional(z.enum(["left", "right"])) }),
  video: z.object({ url: url.refine((s) => /youtube\.com|youtu\.be|vimeo\.com/i.test(s), "Use a YouTube or Vimeo link") }),
  cta: z.object({ heading: text(150), text: optional(text(400)), buttonLabel: optional(text(40)), action: z.enum(["counselling", "apply", "link"]), link: optional(url) }),
};
export const SECTION_TYPES = Object.keys(SECTION_DATA);

export const sectionSchema = z
  .object({
    id: z.string().trim().regex(/^[a-z0-9-]{2,40}$/, "Section id: lowercase letters, numbers, hyphens"),
    type: z.enum(SECTION_TYPES),
    title: optional(text(150)),
    subtitle: optional(text(300)),
    navLabel: optional(text(30)),
    visible: z.boolean().default(true),
    data: z.unknown(),
  })
  .transform((s, ctx) => {
    const r = SECTION_DATA[s.type].safeParse(s.data ?? {});
    if (!r.success) {
      for (const i of r.error.issues) ctx.addIssue({ code: "custom", path: ["data", ...i.path], message: `${s.title || s.type}: ${i.message}` });
      return z.NEVER;
    }
    return { ...s, title: s.title || "", subtitle: s.subtitle || "", navLabel: s.navLabel || "", data: r.data };
  });

const seo = z.object({ title: optional(text(70)), description: optional(text(170)), keywords: optional(strList(20, 60)) });

export const pageParams = z.object({ kind: z.enum(["course", "university", "specialization"]), id: objectId });
export const pageBody = z
  .object({
    sections: optional(z.array(sectionSchema).max(40)),
    layout: optional(z.array(z.object({ key: z.string().trim().max(40), visible: z.boolean().default(true) })).max(80)),
    seo: optional(seo),
    aliases: optional(strList(20, 80)),
    status: optional(z.enum(["draft", "published"])),
  })
  .refine((b) => !b.sections || new Set(b.sections.map((s) => s.id)).size === b.sections.length, "Two sections have the same id");

// ---------------------------------------------------------------- admin entities
export const domainBody = z.object({
  name: text(80).min(2, "Name is required"),
  slug,
  shortName: optional(text(30)),
  description: optional(text(600)),
  icon: optional(text(300)),
  order: optional(z.coerce.number().int()),
  isActive: optional(z.boolean()),
  keywords: optional(strList(30, 40)),
  seo: optional(seo),
});

export const specializationBody = z.object({
  course: objectId,
  name: text(120).min(2, "Name is required"),
  slug: optional(slug),
  shortDescription: optional(text(400)),
  description: optional(html()),
  image: optional(url),
  duration: optional(text(60)),
  eligibility: optional(text(600)),
  careerRoles: optional(z.array(z.object({ role: text(100), salary: optional(text(60)) })).max(30)),
  skills: optional(strList(30, 60)),
  faqs: optional(z.array(z.object({ question: text(300), answer: text(3000) })).max(40)),
  order: optional(z.coerce.number().int()),
  status: optional(z.enum(["draft", "published"])),
  seo: optional(seo),
  aliases: optional(strList(20, 80)),
  sections: optional(z.array(sectionSchema).max(40)),
  layout: optional(z.array(z.object({ key: z.string().trim().max(40), visible: z.boolean().default(true) })).max(80)),
  universityIds: optional(ids),
});
export const specializationUpdate = specializationBody.partial().extend({ course: optional(objectId) });
export const adminSpecQuery = z.object({
  course: optional(objectId), status: optional(z.enum(["draft", "published"])), q: optional(text(100)),
  page: optional(z.coerce.number().int().min(1)), limit: optional(z.coerce.number().int().min(1).max(100)),
});

export const offeringBody = z.object({
  university: objectId,
  course: objectId,
  specializations: optional(ids),
  specializationNames: optional(strList(100, 120)),
  fees: optional(z.object({ total: optional(text(60)), perSemester: optional(text(60)), registration: optional(text(60)), emiFrom: optional(text(60)), amount: optional(num.nullable()) })),
  duration: optional(text(60)),
  mode: optional(text(30)),
  eligibility: optional(text(600)),
  details: optional(text(2000)),
  applyLink: optional(url),
  brochureLink: optional(url),
  displayOrder: optional(z.coerce.number().int()),
  isTopRated: optional(z.boolean()),
  badgeText: optional(text(40)),
  isActive: optional(z.boolean()),
});
export const offeringQuery = z.object({ course: optional(objectId), university: optional(objectId) });

export const blogLinksBody = z.object({
  courses: optional(ids), universities: optional(ids), specializations: optional(ids), domains: optional(ids),
  tags: optional(strList(30, 50)),
});

export const courseDomainBody = z.object({ domain: objectId.nullable() });
