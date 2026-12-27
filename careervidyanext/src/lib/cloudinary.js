// Ask Cloudinary for a smaller copy of an uploaded image: the best format the
// browser supports (WebP/AVIF), automatic quality, and at most `width` pixels
// wide. Other URLs, and Cloudinary URLs that already have options, are left as is.
export function cldUrl(url, width) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com/")) return url;
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (at === -1) return url;
  // photos only: PDFs (brochures) and SVGs must stay exactly as uploaded
  if (!/\.(jpe?g|png|webp|avif|gif|bmp|tiff?)(\?|#|$)/i.test(url)) return url;
  const rest = url.slice(at + marker.length);
  // already transformed (e.g. "w_800,..." or "f_auto/...")
  if (/^[a-z]{1,3}_[^/]+\//.test(rest)) return url;
  const opts = ["f_auto", "q_auto", width ? `w_${Math.round(width)}` : null, width ? "c_limit" : null]
    .filter(Boolean)
    .join(",");
  return url.slice(0, at + marker.length) + opts + "/" + rest;
}
