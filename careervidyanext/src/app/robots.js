import { SITE, PRIVATE_PREFIXES } from "@/config/seo";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [...PRIVATE_PREFIXES.map((p) => `${p}/`), ...PRIVATE_PREFIXES, "/api/", "/newsletter/", "/compare", "/coming-soon", "/preview/"],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
