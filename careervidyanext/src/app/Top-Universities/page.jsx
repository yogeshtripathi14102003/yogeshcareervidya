import { pageMetadata } from "@/lib/seo";
import UniversitiesClient from "./UniversitiesClient";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

export const revalidate = 3600;

// ✅ SEO FIX: this page's canonical, openGraph.url, and JSON-LD schema URLs
// were all hardcoded to "/universities" — a DIFFERENT URL than the one this
// page actually serves. UniversitiesClient.jsx imports
// `@/app/top-universities/Comparenow.jsx`, confirming this page physically lives
// at /Top-Universities. A canonical tag should self-reference the page's own URL
// (unless intentionally consolidating a real duplicate page onto another) —
// pointing it at a URL that may not even exist tells Google "don't index
// me, index this other page instead," which can suppress this page from
// search results entirely by mistake.
const PAGE_URL = "https://careervidya.in/Top-Universities";

export const metadata = pageMetadata("/top-universities");

async function getUniversities() {
  const { ok, data } = await serverFetch(ENDPOINTS.university.root, {
    next: {
      revalidate: 3600,
      tags: ["universities"],
    },
  });

  if (!ok) {
    return [];
  }

  return data?.data || [];
}

function generateUniversitySchema(universities) {
  const items = universities
    .filter((university) => university)
    .slice(0, 100)
    .map((university, index) => {
      const name =
        university.name ||
        university.universityName ||
        university.title ||
        "Online University";

      const description =
        university.description ||
        university.shortDescription ||
        `Explore online degree programs and courses offered by ${name}.`;

      const slug =
        university.slug ||
        university.universitySlug ||
        university._id;

      return {
        "@type": "ListItem",
        position: index + 1,
        name,
        description,
        // ✅ FIX: was `https://careervidya.in/universities/${slug}` — but
        // the real single-university detail page route is
        // /university/[slug] (singular, confirmed by the generateMetadata
        // canonical in that page: `https://careervidya.in/university/${slug}`).
        // The old URLs here pointed to pages that don't exist, which is
        // exactly the kind of thing that gets structured data flagged or
        // ignored by Google.
        url: slug
          ? `https://careervidya.in/university/${slug}`
          : PAGE_URL,
      };
    });

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Top Online Universities in India",
    description:
      "List of top online universities and degree programs available for students and working professionals.",
    numberOfItems: items.length,
    itemListElement: items,
  };
}

export default async function Page() {
  const initialData = await getUniversities();

  const schema = generateUniversitySchema(initialData);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />

      <main>
        <UniversitiesClient initialData={initialData} />
      </main>
    </>
  );
}