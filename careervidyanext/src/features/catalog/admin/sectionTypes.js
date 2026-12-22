// Page-builder section types: what admins can add, their empty starting data,
// cleanup before save and the same checks the server runs (catalog.validation.js).
import { AlignLeft, BarChart3, HelpCircle, Image as ImageIcon, LayoutGrid, List, ListOrdered, Megaphone, PlaySquare, Table } from "lucide-react";

export const SECTION_TYPES = [
  { type: "richText", label: "Text", icon: AlignLeft, hint: "Paragraphs, headings, links", blank: () => ({ html: "" }) },
  { type: "list", label: "Bullet list", icon: List, hint: "Points with ticks or bullets", blank: () => ({ items: [""], style: "check" }) },
  { type: "cards", label: "Cards", icon: LayoutGrid, hint: "Boxes with image, title, text", blank: () => ({ items: [{ title: "", text: "" }], columns: 3 }) },
  { type: "table", label: "Table", icon: Table, hint: "Rows and columns (fees, dates…)", blank: () => ({ columns: ["Column 1", "Column 2"], rows: [["", ""]] }) },
  { type: "faq", label: "FAQs", icon: HelpCircle, hint: "Questions and answers", blank: () => ({ items: [{ q: "", a: "" }] }) },
  { type: "steps", label: "Steps", icon: ListOrdered, hint: "Numbered process", blank: () => ({ items: [{ title: "", text: "" }] }) },
  { type: "stats", label: "Numbers", icon: BarChart3, hint: "Big figures: 95% placement…", blank: () => ({ items: [{ value: "", label: "" }] }) },
  { type: "imageText", label: "Image + text", icon: ImageIcon, hint: "Picture beside text", blank: () => ({ image: "", html: "", imagePosition: "left" }) },
  { type: "video", label: "Video", icon: PlaySquare, hint: "YouTube or Vimeo", blank: () => ({ url: "" }) },
  { type: "cta", label: "Call to action", icon: Megaphone, hint: "Banner with a button", blank: () => ({ heading: "", text: "", buttonLabel: "", action: "counselling", link: "" }) },
];
export const TYPE_META = Object.fromEntries(SECTION_TYPES.map((t) => [t.type, t]));

const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
export const newSectionId = (title, taken) => {
  const base = slug(title) || "section";
  let id = base.length >= 2 ? base : `${base}-x`;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
};

const t = (s) => String(s ?? "").trim();
const textEmpty = (html) => !t(String(html || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " "));

/** Trim strings and drop empty rows, so the saved data is tidy. */
export function cleanSection(s) {
  const d = s.data || {};
  const data = (() => {
    switch (s.type) {
      case "list": return { ...d, items: (d.items || []).map(t).filter(Boolean) };
      case "cards": return { ...d, items: (d.items || []).filter((c) => t(c.title) || !textEmpty(c.text) || t(c.image)).map((c) => ({ title: t(c.title), text: c.text || "", image: t(c.image), link: t(c.link) })) };
      case "table": {
        const columns = (d.columns || []).map(t).filter(Boolean);
        return { columns, rows: (d.rows || []).map((r) => columns.map((_, i) => t(r[i]))).filter((r) => r.some(Boolean)) };
      }
      case "faq": return { items: (d.items || []).filter((f) => t(f.q) || !textEmpty(f.a)).map((f) => ({ q: t(f.q), a: f.a || "" })) };
      case "steps": return { items: (d.items || []).filter((x) => t(x.title)).map((x) => ({ title: t(x.title), text: x.text || "" })) };
      case "stats": return { items: (d.items || []).filter((x) => t(x.value) || t(x.label)).map((x) => ({ value: t(x.value), label: t(x.label) })) };
      case "video": return { url: t(d.url) };
      case "cta": return { ...d, heading: t(d.heading), text: t(d.text), buttonLabel: t(d.buttonLabel), link: t(d.link) };
      case "imageText": return { ...d, image: t(d.image) };
      default: return d;
    }
  })();
  return { ...s, title: t(s.title), subtitle: t(s.subtitle), navLabel: t(s.navLabel), data };
}

const isUrl = (s) => !s || /^(https?:\/\/|\/)/i.test(s);

/** Problems in one (cleaned) section: { field: message }. Empty object = OK. */
export function sectionErrors(s) {
  const e = {};
  const d = s.data || {};
  const need = (cond, key, msg) => cond && (e[key] = msg);
  switch (s.type) {
    case "richText": need(textEmpty(d.html), "html", "Write some text"); break;
    case "list": need(!d.items?.length, "items", "Add at least one point"); break;
    case "cards":
      need(!d.items?.length, "items", "Add at least one card");
      (d.items || []).forEach((c, i) => { need(!isUrl(c.image), `items.${i}.image`, "Image must be a link"); need(!isUrl(c.link), `items.${i}.link`, "Link must start with https:// or /"); });
      break;
    case "table": need(!d.columns?.length, "columns", "Add at least one column"); need(!d.rows?.length, "rows", "Add at least one row"); break;
    case "faq": need(!d.items?.length, "items", "Add at least one question"); (d.items || []).forEach((f, i) => need(!f.q, `items.${i}.q`, "Question is required")); break;
    case "steps": need(!d.items?.length, "items", "Add at least one step"); break;
    case "stats": need(!d.items?.length, "items", "Add at least one number"); break;
    case "imageText": need(textEmpty(d.html), "html", "Write some text"); need(!isUrl(d.image), "image", "Image must be a link"); break;
    case "video": need(!/youtube\.com|youtu\.be|vimeo\.com/i.test(d.url || ""), "url", "Paste a YouTube or Vimeo link"); break;
    case "cta":
      need(!d.heading, "heading", "Heading is required");
      need(d.action === "link" && !d.link, "link", "Add the button link");
      need(!isUrl(d.link), "link", "Link must start with https:// or /");
      break;
    default:
  }
  if (s.title && s.title.length > 150) e.title = "Title is too long (max 150)";
  return e;
}
