import { assetUrl } from "@/lib/api/assets.js";
import { buildMetadata, excerpt, notFoundMetadata } from "@/lib/seo";
import UniversityDetail from "@/app/university/UniversityDetail.jsx";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { notFound } from "next/navigation";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

/* =========================================================
   PAGE CONFIG
========================================================= */

export const revalidate = 90;
export const dynamicParams = true; // ✅ New slugs bhi render honge

const SITE_URL = "https://careervidya.in";

/* =========================================================
   GET UNIVERSITY
========================================================= */

async function getUniversityData(slug) {
    try {
        const { ok, data } = await serverFetch(
            ENDPOINTS.university.bySlug(encodeURIComponent(slug)),
            {
                next: {
                    revalidate: 90,
                },
            }
        );

        if (!ok) return null;

        return data?.data || null;
    } catch (error) {
        console.error("Failed to fetch university:", error);
        return null;
    }
}

/** Linked catalog data: courses with fees + specialization pages, articles, similar universities. */
async function getUniversityGraph(slug) {
    const { ok, data } = await serverFetch(ENDPOINTS.catalog.universityGraph(slug), { next: { revalidate: 300 } }).catch(() => ({ ok: false }));
    return ok ? data?.data || null : null;
}

/* =========================================================
   GENERATE STATIC PARAMS (SSG)
========================================================= */

export async function generateStaticParams() {
    try {
        const { ok, data } = await serverFetch(ENDPOINTS.university.root);

        if (!ok) return [];

        const universities = data?.data || [];

        return universities
            .filter((u) => u?.slug)
            .map((u) => ({ slug: u.slug }));
    } catch (error) {
        console.error("generateStaticParams error:", error);
        return [];
    }
}

/* =========================================================
   METADATA (Dynamic)
========================================================= */

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await getUniversityData(slug);
    if (!data) return notFoundMetadata("University");

    return buildMetadata({
        title: `${/\bonline\b/i.test(data.name) ? data.name : `${data.name} Online`}: Courses, Fees & Admission`,
        description:
            excerpt(data?.description) ||
            `Explore ${data.name} online courses, fees, eligibility and admission process. Get free admission guidance from CareerVidya.`,
        path: `/university/${encodeURIComponent(slug)}`,
        image: data?.universityImage ? assetUrl(data.universityImage) : undefined,
        keywords: [data.name, `${data.name} online`, `${data.name} admission`, `${data.name} fees`, `${data.name} courses`],
    });
}

/* =========================================================
   PAGE
========================================================= */

export default async function Page({ params }) {
    const { slug } = await params;
    const [data, graph] = await Promise.all([getUniversityData(slug), getUniversityGraph(slug)]);

    // Invalid/deleted university → 404
    if (!data) {
        notFound();
    }

    return <UniversityDetail initialData={data} graph={graph} />;
}