import { buildMetadata, excerpt, notFoundMetadata } from "@/lib/seo";
import CourseDetailClient from "@/app/course/CourseDetailClient.jsx";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { notFound } from "next/navigation";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

const SITE_URL = "https://careervidya.in";

async function getCourseData(slug) {
  const { ok, data } = await serverFetch(
    ENDPOINTS.course.bySlug(encodeURIComponent(slug)),
    {
      next: {
        revalidate: 3600,
      },
    }
  );

  if (!ok) return null;

  return data?.course || null;
}

/** Everything linked to the course: specializations (with their pages), universities, coupons, articles. */
async function getCourseGraph(slug) {
  const { ok, data } = await serverFetch(ENDPOINTS.catalog.courseGraph(slug), { next: { revalidate: 300 } }).catch(() => ({ ok: false }));
  return ok ? data?.data || null : null;
}

/* =========================================================
   GENERATE STATIC PARAMS
   ---------------------------------------------------------
   IMPORTANT FIX: Without this function, Next.js has no way of
   knowing which course slugs exist at build time. That forces
   every /course/[slug] page to be rendered dynamically on each
   request instead of being pre-built as a static page — which
   is exactly what was causing <title>, canonical, and meta tags
   to stream into <body> instead of <head> (the SEO issue).

   Adding this tells Next.js all known slugs upfront, so it can
   pre-render (SSG) each course page at build time, and refresh
   them periodically via ISR (revalidate: 3600 above).

   NOTE: Double-check the endpoint/limit below matches whatever
   your other pages (e.g. Explore page's getCourses()) already
   use to fetch the full course list — adjust if different.
========================================================= */
export async function generateStaticParams() {
  const { ok, data } = await serverFetch(`${ENDPOINTS.course.root}?limit=200`);

  if (!ok) return [];

  const courses = data?.courses || [];

  return courses
    .filter((c) => c?.slug)
    .map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourseData(slug);
  if (!course) return notFoundMetadata("Course");

  const name = course.name?.trim() || "Online Course";
  return buildMetadata({
    title: `${name}: Fees, Eligibility & Universities`,
    description:
      excerpt(course?.overview?.[0]?.description) ||
      `Explore ${name}: eligibility, fees, duration, top universities and career opportunities. Free counselling from CareerVidya.`,
    path: `/course/${slug}`,
    image: course?.courseLogo?.url,
    keywords: [name, `${name} online`, `${name} fees`, `${name} eligibility`, `${name} admission`],
  });
}

export default async function Page({ params }) {
  const { slug } = await params;

  const [course, graph] = await Promise.all([getCourseData(slug), getCourseGraph(slug)]);

  if (!course) {
    notFound();
  }

  return <CourseDetailClient course={course} graph={graph} />;
}