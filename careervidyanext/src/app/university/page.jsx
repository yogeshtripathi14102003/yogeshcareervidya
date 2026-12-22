import { pageMetadata } from "@/lib/seo";
import { serverFetch, resolveImageUrl } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

/* =========================================================
   PAGE CONFIG
========================================================= */

export const revalidate = 3600;

const SITE_URL = "https://careervidya.in";
const PAGE_URL = `${SITE_URL}/university`;
const OG_IMAGE = `${SITE_URL}/images/universities-og.jpg`;

/* =========================================================
   SEO METADATA
========================================================= */

export const metadata = pageMetadata("/university");

/* =========================================================
   GET UNIVERSITIES
========================================================= */

async function getUniversities() {
    try {
        const { ok, data } = await serverFetch(ENDPOINTS.university.root, {
            next: { revalidate: 3600 },
        });

        if (!ok) return [];

        const universities = data?.data || [];

        return universities
            .filter((university) => university?.slug)
            .map((university) => ({
                ...university,
                universityImageUrl: resolveImageUrl(
                    university.universityImage,
                    "/fallback-logo.png"
                ),
            }));
    } catch (error) {
        console.error("Failed to fetch universities:", error);
        return [];
    }
}

/* =========================================================
   PAGE
========================================================= */

export default async function Page() {
    const universities = await getUniversities();

    // =====================================================
    // ✅ SEO SCHEMAS
    // =====================================================

    // ---------- Breadcrumb Schema ----------
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: SITE_URL,
            },
            {
                "@type": "ListItem",
                position: 2,
                name: "Universities",
                item: PAGE_URL,
            },
        ],
    };

    // ---------- ItemList Schema (Universities Listing) ----------
    const itemListSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Top Online Universities in India",
        description:
            "List of top UGC-recognized online universities in India offering various online degree programs.",
        numberOfItems: universities.length,
        itemListElement: universities.map((uni, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
                "@type": "EducationalOrganization",
                name: uni.name,
                url: `${SITE_URL}/university/${uni.slug}`,
                logo: uni.universityImageUrl,
            },
        })),
    };

    return (
        <main>
            {/* ✅ SEO SCHEMAS */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(breadcrumbSchema),
                }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(itemListSchema),
                }}
            />

            {/* ✅ H1 for SEO */}
            <h1 className="sr-only">
                Top Online Universities in India
            </h1>

            {/* ✅ Fixed: Alag listing component use karo */}
        </main>
    );
}