import { pageMetadata } from "@/lib/seo";
// const PAGE_URL = "https://careervidya.in/explore";
// // TODO: replace with a real 1200x630 OG image hosted on your domain.
// const OG_IMAGE = "https://careervidya.in/images/og-explore.jpg";

import ExploreClient from "./ExploreClient";
import { serverFetch, resolveImageUrl } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

/* =========================================================
   PAGE CONFIG
========================================================= */

export const revalidate = 3600;

const SITE_URL = "https://careervidya.in";
const PAGE_URL = `${SITE_URL}/explore`;

const OG_IMAGE = `${SITE_URL}/images/og-explore.jpg`;

/* =========================================================
   SEO METADATA
========================================================= */

export const metadata = pageMetadata("/explore");

/* =========================================================
   GET COURSES + UNIVERSITIES
========================================================= */

async function getData() {
  try {
    const [courseResult, uniResult] = await Promise.all([
      serverFetch(`${ENDPOINTS.course.root}?limit=40`, {
        next: {
          revalidate: 3600,
        },
      }),

      serverFetch(ENDPOINTS.university.root, {
        next: {
          revalidate: 3600,
        },
      }),
    ]);

    const initialCourses = courseResult.ok
      ? courseResult.data?.courses || []
      : [];

    const rawUnis = uniResult.ok
      ? uniResult.data?.data || []
      : [];

    /* =====================================================
       RESOLVE UNIVERSITY IMAGES
    ===================================================== */

    const initialUnis = rawUnis
      .filter((uni) => uni?.slug)
      .map((uni) => ({
        ...uni,

        universityImageUrl: resolveImageUrl(
          uni.universityImage,
          "/fallback-logo.png"
        ),
      }));

    /* =====================================================
       REMOVE INVALID COURSES
    ===================================================== */

    const validCourses = initialCourses.filter(
      (course) => course?.slug
    );

    return {
      initialCourses: validCourses,
      initialUnis,
    };
  } catch (error) {
    console.error("Failed to load Explore data:", error);

    return {
      initialCourses: [],
      initialUnis: [],
    };
  }
}

/* =========================================================
   PAGE
========================================================= */

export default async function Page() {
  const data = await getData();

  return (
    <main>
      {/* =====================================================
          SEO H1

          IMPORTANT:
          Keep the H1 in the server-rendered page so search
          engines can see it without depending on client JS.
      ===================================================== */}

      <h1 className="sr-only">
        Explore Online Courses & Universities
      </h1>

      <ExploreClient initialData={data} />
    </main>
  );
}

