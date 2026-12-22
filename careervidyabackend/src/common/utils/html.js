// Escape user-supplied text before putting it in an HTML email/template.
const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (v = "") => String(v ?? "").replace(/[&<>"']/g, (c) => MAP[c]);
