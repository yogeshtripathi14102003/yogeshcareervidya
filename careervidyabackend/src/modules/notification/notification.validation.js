import { z, optional, requiredText, formBoolean } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

// url may be a site-relative path ("/courses/mba") or a full https link.
// A bare domain ("www.site.com/x") is upgraded to https://; javascript:/data: links are refused (XSS).
const withScheme = (u) =>
  typeof u === "string" && /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u.trim()) ? `https://${u.trim()}` : u;
const link = z.preprocess(withScheme, z.string().trim().max(1000)).refine((u) => u.startsWith("/") || /^https?:\/\//i.test(u), "URL must start with / or http(s)://");

export const createSchema = z.object({
  title: requiredText("Title"),
  description: requiredText("Description", 2000),
  url: optional(link),
});

export const updateSchema = createSchema.extend({ isRead: optional(formBoolean) }).partial();
