import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { SITE, SITEMAP_PATHS } from "@/config/seo";
import { API_URL } from "@/lib/api/apiUrl.js";

const SITE_URL = SITE.url;

// Fetches every page of a paginated list endpoint, up to a safety cap, and
// never throws — a slow/broken backend section just means fewer sitemap
// entries, not a 500 on /sitemap.xml.
async function fetchAllPages(path, { itemsKey, totalPagesKey, maxPages = 20 }) {
  if (!API_URL) return [];
  const items = [];

  for (let page = 1; page <= maxPages; page++) {
    try {
      const res = await fetch(`${API_URL}${path}?page=${page}&limit=50`, {
        next: { revalidate: 3600 },
      });
      if (!res.ok) break;
      const json = await res.json();
      const pageItems = json[itemsKey] || [];
      items.push(...pageItems);

      const totalPages = json[totalPagesKey] || 1;
      if (page >= totalPages) break;
    } catch {
      break; // don't let one bad page take down the whole sitemap
    }
  }

  return items;
}

async function fetchAll(path, { dataKey = "data" } = {}) {
  if (!API_URL) return [];
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return json[dataKey] || [];
  } catch {
    return [];
  }
}

export default async function sitemap() {
  // Static pages come from config/seo.js (every page not marked noindex).
  const staticRoutes = SITEMAP_PATHS.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const [courses, universities, blogs, specializations, domains] = await Promise.all([
    fetchAllPages(ENDPOINTS.course.root, { itemsKey: "courses", totalPagesKey: "totalPages" }),
    fetchAll(ENDPOINTS.university.root),
    fetchAll(ENDPOINTS.blog.root),
    fetchAll(ENDPOINTS.catalog.specializationPaths), // [{ course, slug, updatedAt }]
    fetchAll(ENDPOINTS.catalog.domains),
  ]);

  // Connected catalog pages: one per specialization, one per domain.
  const specializationRoutes = specializations
    .filter((p) => p?.course && p?.slug)
    .map((p) => ({
      url: `${SITE_URL}/course/${p.course}/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  const domainRoutes = domains
    .filter((d) => d?.slug && d.courseCount > 0)
    .map((d) => ({ url: `${SITE_URL}/explore/${d.slug}`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.75 }));

  const courseRoutes = courses
    .filter((c) => c?.slug)
    .map((c) => ({
      url: `${SITE_URL}/course/${c.slug}`,
      lastModified: c.createdAt ? new Date(c.createdAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const universityRoutes = universities
    .filter((u) => u?.slug)
    .map((u) => ({
      url: `${SITE_URL}/university/${u.slug}`,
      lastModified: u.updatedAt || u.createdAt ? new Date(u.updatedAt || u.createdAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const blogRoutes = blogs
    .filter((b) => b?.slug)
    .map((b) => ({
      url: `${SITE_URL}/blog/${b.slug}`,
      lastModified: b.updatedAt || b.createdAt ? new Date(b.updatedAt || b.createdAt) : new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [...staticRoutes, ...domainRoutes, ...courseRoutes, ...specializationRoutes, ...universityRoutes, ...blogRoutes];
}
