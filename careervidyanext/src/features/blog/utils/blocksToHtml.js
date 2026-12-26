// Turns a blog's content into one HTML document for the rich-text editor.
// Older posts were saved as separate blocks (heading, paragraph, image, table…);
// newer ones are a single { type: "html" } block. Either way, the editor gets
// every piece of the post, in order, so editing shows the whole blog.

const esc = (v = "") =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const alignClass = (align) =>
  align && align !== "left" ? ` class="ql-align-${align}"` : "";

const colorStyle = (color) =>
  color && !/^#0{3}(0{3})?$/i.test(color) ? ` style="color:${esc(color)}"` : "";

// Rich-text fragments come wrapped in <p>; give each paragraph the block's alignment.
const withAlign = (html, align) => {
  const src = String(html || "").trim();
  if (!src) return "";
  const wrapped = /^<(p|h[1-6]|ul|ol|div|blockquote|pre|table)\b/i.test(src) ? src : `<p>${src}</p>`;
  return align && align !== "left"
    ? wrapped.replace(/<p(?=[\s>])(?![^>]*class=)/gi, `<p class="ql-align-${align}"`)
    : wrapped;
};

// Inner HTML of a fragment without its outer <p> wrappers (for list items and quotes).
const inline = (html = "") =>
  String(html).replace(/<\/p>\s*<p[^>]*>/gi, "<br>").replace(/<\/?p[^>]*>/gi, "").trim();

export const toEmbedUrl = (url = "") => {
  const u = String(url).trim();
  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/i);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = u.match(/vimeo\.com\/(\d+)/i);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return u;
};

const blockToHtml = (b) => {
  if (!b) return "";
  switch (b.type) {
    case "html":
      return String(b.text || "");
    case "heading":
    case "subheading": {
      const level = Math.min(Math.max(Number(b.level) || (b.type === "subheading" ? 3 : 2), 1), 6);
      if (!b.text) return "";
      return `<h${level}${alignClass(b.align)}>${colorStyle(b.color) ? `<span${colorStyle(b.color)}>${esc(b.text)}</span>` : esc(b.text)}</h${level}>`;
    }
    case "paragraph": {
      const html = withAlign(b.text, b.align);
      return colorStyle(b.color) ? html.replace(/<p(?=[\s>])/gi, `<p${colorStyle(b.color)}`) : html;
    }
    case "quote":
      return b.text ? `<blockquote>${inline(b.text)}</blockquote>` : "";
    case "code":
      return b.text ? `<pre>${esc(b.text)}</pre>` : "";
    case "list":
    case "number_list": {
      const items = (b.list_items || []).filter((i) => String(i || "").trim());
      if (!items.length) return "";
      const tag = b.type === "number_list" || b.list_style === "numbered" ? "ol" : "ul";
      return `<${tag}>${items.map((i) => `<li>${inline(i)}</li>`).join("")}</${tag}>`;
    }
    case "image": {
      if (!b.media?.url) return "";
      const align = ` class="ql-align-${b.media?.align || b.align || "center"}"`;
      const caption = b.media?.caption ? `<p${align}><em>${esc(b.media.caption)}</em></p>` : "";
      return `<p${align}><img src="${esc(b.media.url)}" alt="${esc(b.media?.alt || b.media?.caption || "")}"></p>${caption}`;
    }
    case "video": {
      if (!b.media?.url) return "";
      const caption = b.media?.caption ? `<p class="ql-align-center"><em>${esc(b.media.caption)}</em></p>` : "";
      return `<iframe class="ql-video" frameborder="0" allowfullscreen="true" src="${esc(toEmbedUrl(b.media.url))}"></iframe>${caption}`;
    }
    case "table": {
      const headers = b.table?.headers || [];
      const rows = b.table?.rows || [];
      if (!headers.length && !rows.length) return "";
      const head = headers.length ? `<tr>${headers.map((h) => `<td><strong>${esc(h)}</strong></td>`).join("")}</tr>` : "";
      const body = rows.map((r) => `<tr>${(r || []).map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("");
      return `<table><tbody>${head}${body}</tbody></table>`;
    }
    default:
      return b.text ? withAlign(b.text) : "";
  }
};

export const blocksToHtml = (content = []) =>
  (Array.isArray(content) ? content : []).map(blockToHtml).filter(Boolean).join("");

// Quill 2 writes every space as &nbsp; — that stops long lines wrapping on phones.
export const cleanEditorHtml = (html = "") =>
  String(html)
    .replace(/&nbsp;/g, " ")
    .replace(/(<p><br><\/p>)+$/i, "")
    .trim();

export const isEditorEmpty = (html = "") =>
  !/<(img|iframe|video|table)\b/i.test(html) &&
  !String(html).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

export const countWords = (html = "") =>
  String(html).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").split(/\s+/).filter(Boolean).length;
