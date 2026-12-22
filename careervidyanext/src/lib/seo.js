import { PAGE_SEO, SITE } from "@/config/seo";

const BRAND = /career\s?vidya/i;

// "Career Vidya | X" / "X | Careervidya" -> one consistent brand suffix.
function fullTitle(title) {
  if (!title) return SITE.defaultTitle;
  const clean = title.replace(/career\s?vidya/gi, SITE.name);
  return BRAND.test(clean) ? clean : `${clean} | ${SITE.name}`;
}

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Full Next.js metadata for one page: title, description, canonical,
 * Open Graph, Twitter card and robots — always in the same shape.
 */
export function buildMetadata({
  title,
  description = SITE.defaultDescription,
  path = "/",
  image,
  keywords,
  noindex = false,
  type = "website",
  publishedTime,
  modifiedTime,
}) {
  const t = fullTitle(title);
  const img = image ? absoluteUrl(image) : absoluteUrl(SITE.ogImage);
  return {
    title: { absolute: t },
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: absoluteUrl(path) },
    robots: noindex
      ? { index: false, follow: false, googleBot: { index: false, follow: false } }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: {
      type,
      url: absoluteUrl(path),
      siteName: SITE.name,
      locale: SITE.locale,
      title: t,
      description,
      images: [{ url: img, alt: t, ...(image ? {} : SITE.ogImageSize) }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", site: SITE.twitter, title: t, description, images: [img] },
  };
}

/** Metadata for a static page, read from config/seo.js. */
export function pageMetadata(path, overrides = {}) {
  const entry = PAGE_SEO[path];
  if (!entry && process.env.NODE_ENV !== "production") {
    console.warn(`[seo] no PAGE_SEO entry for ${path}`);
  }
  return buildMetadata({ path, ...entry, ...overrides });
}

// ---- structured data (JSON-LD) helpers

export function breadcrumbLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SITE.name,
    url: SITE.url,
    logo: absoluteUrl("/fallback-logo.png"),
    sameAs: [
      "https://x.com/CareerVidya",
      "https://www.instagram.com/career_vidya/",
      "https://www.facebook.com/Career-Vidya",
      "https://youtube.com/@careervidya02",
    ],
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE.url}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

/** Plain-text summary of HTML/rich text for meta descriptions (~155 chars). */
export function excerpt(html, max = 155) {
  const text = String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max) > 80 ? text.lastIndexOf(" ", max) : max).trim() + "…";
}

/** Metadata for a record that wasn't found: not indexed, generic title. */
export function notFoundMetadata(what = "Page") {
  return buildMetadata({ title: `${what} Not Found`, noindex: true });
}
