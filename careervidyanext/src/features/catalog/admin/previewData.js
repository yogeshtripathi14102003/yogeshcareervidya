// Turns an admin form's FormData (exactly what "Save" would send) into the page
// document the public page renders — for the phone / desktop preview before publishing.
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

// One local URL per picked file (images not uploaded yet still show in the preview).
const urls = new WeakMap();
export const fileUrl = (f) => {
  if (!(f instanceof Blob)) return f;
  if (!urls.has(f)) urls.set(f, URL.createObjectURL(f));
  return urls.get(f);
};

const parse = (v) => {
  const s = String(v).trim();
  if ((s.startsWith("[") && s.endsWith("]")) || (s.startsWith("{") && s.endsWith("}"))) {
    try {
      return JSON.parse(s);
    } catch {
      /* plain text */
    }
  }
  return v;
};

/** FormData → { fields (JSON parsed), files: { name: [File] } } */
export function readFormData(fd) {
  const fields = {};
  const files = {};
  for (const [k, v] of fd.entries()) {
    if (v instanceof File) (files[k] ||= []).push(v);
    else fields[k] = parse(v);
  }
  return { fields, files };
}

const toSlug = (s) => String(s || "preview").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "preview";

/**
 * Course preview — mirrors the backend's create/update mapping:
 * items flagged isNew take the next uploaded image, others keep their saved one.
 */
export function coursePreview(fd, existing = {}) {
  const { fields, files } = readFormData(fd);
  const img = (f) => ({ public_id: "", url: fileUrl(f) });
  const attach = (items, uploaded = [], old = []) => {
    if (!Array.isArray(items)) return old || [];
    let p = 0;
    return items.map((it, i) => {
      const o = { ...it };
      if (o.isNew && uploaded[p]) o.image = img(uploaded[p++]);
      else if (old?.[i]?.image?.url) o.image = old[i].image;
      else if (!o.image?.url) o.image = { public_id: "", url: "" };
      delete o.isNew;
      return o;
    });
  };
  const doc = { ...existing, ...fields };
  doc.overview = attach(fields.overview, files.overviewImages, existing.overview);
  doc.whyChooseUs = attach(fields.whyChooseUs, files.whyChooseUsImages, existing.whyChooseUs);
  if (files.courseLogo?.[0]) doc.courseLogo = img(files.courseLogo[0]);
  if (doc.onlineCourseWorthIt && typeof doc.onlineCourseWorthIt === "object") {
    const pic = files.onlineCourseWorthItImage?.[0];
    doc.onlineCourseWorthIt = { ...doc.onlineCourseWorthIt, image: pic ? img(pic) : existing.onlineCourseWorthIt?.image || doc.onlineCourseWorthIt.image };
  }
  doc._id ||= "preview";
  doc.slug ||= toSlug(doc.name);
  return doc;
}

/** Replace "cvfile:<field>" markers (from the backend preview) with local file URLs. */
const swap = (v, map) => {
  if (typeof v === "string") return v.startsWith("cvfile:") ? map[v.slice(7)] || "" : v;
  if (Array.isArray(v)) return v.map((x) => swap(x, map));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x, map)]));
  return v;
};

/**
 * University preview — the backend runs its real save mapping without saving or
 * uploading (files are sent empty; their local copies are shown instead).
 */
export async function universityPreview(fd, { previewOf } = {}) {
  const light = new FormData();
  const map = {};
  for (const [k, v] of fd.entries()) {
    if (v instanceof File) {
      map[k] = fileUrl(v);
      light.append(k, new File([""], v.name || "file", { type: v.type || "application/octet-stream" }));
    } else light.append(k, v);
  }
  if (previewOf) light.append("previewOf", previewOf);
  const r = await api.post(`${ENDPOINTS.university.root}/preview`, light);
  return swap(r.data?.data || {}, map);
}
