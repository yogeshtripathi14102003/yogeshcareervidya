// /coupons — rendered on the server so the offers are in the HTML search engines
// read (the browser then refreshes the list). ?university=<slug> pre-selects one
// university (links from university pages); the canonical URL stays /coupons.
import JsonLd from "@/components/seo/JsonLd.jsx";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { absoluteUrl, breadcrumbLd } from "@/lib/seo";
import CouponsClient from "./CouponsClient.jsx";

async function fetchCoupons() {
  try {
    const res = await serverFetch(`${ENDPOINTS.coupons.public}?limit=50`, { next: { revalidate: 300 } });
    return Array.isArray(res?.data?.data) ? res.data.data : null;
  } catch {
    return null; // the page then loads them in the browser
  }
}

const courseOf = (c) => c.course?.title || c.course?.name || "";
const universityOf = (c) => c.university?.name || "";

function offersLd(coupons) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "CareerVidya admission coupons",
    url: absoluteUrl("/coupons"),
    numberOfItems: coupons.length,
    itemListElement: coupons.slice(0, 30).map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: [c.label, courseOf(c) && `on ${courseOf(c)}`, universityOf(c) && `at ${universityOf(c)}`].filter(Boolean).join(" "),
      url: absoluteUrl("/coupons"),
    })),
  };
}

export default async function CouponsPage({ searchParams }) {
  const [coupons, params] = await Promise.all([fetchCoupons(), searchParams]);
  const slug = typeof params?.university === "string" ? params.university.toLowerCase() : "";
  const preselected = slug && coupons?.find((c) => (c.university?.slug || "").toLowerCase() === slug);

  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Coupons", path: "/coupons" }])} />
      {coupons?.length > 0 && <JsonLd data={offersLd(coupons)} />}
      <CouponsClient initialCoupons={coupons} initialUniversity={preselected ? universityOf(preselected) : "All Universities"} />
    </>
  );
}
