// /explore/<domain> — e.g. /explore/management. A study area: its courses,
// specializations and the universities teaching them (filterable), all from the catalog.
import { notFound } from "next/navigation";
import { buildMetadata, notFoundMetadata, absoluteUrl } from "@/lib/seo";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import JsonLd from "@/components/seo/JsonLd.jsx";
import DomainClient from "./DomainClient.jsx";

export const revalidate = 300;
export const dynamicParams = true;

async function getDomains() {
  const { ok, data } = await serverFetch(ENDPOINTS.catalog.domains, { next: { revalidate: 300 } }).catch(() => ({ ok: false }));
  return ok ? data?.data || [] : [];
}

export async function generateStaticParams() {
  return (await getDomains()).map((d) => ({ domain: d.slug }));
}

export async function generateMetadata({ params }) {
  const { domain } = await params;
  const d = (await getDomains()).find((x) => x.slug === domain);
  if (!d) return notFoundMetadata("Domain");
  const names = d.courses.slice(0, 4).map((c) => c.name.replace(/\([^)]*\)/g, "").trim());
  return buildMetadata({
    title: `Online ${d.name} Courses: Universities, Fees & Specializations`,
    description: d.description || `Explore ${d.courseCount} online ${d.name} courses (${names.join(", ")}) — compare universities, fees, approvals and specializations. Free counselling.`,
    path: `/explore/${d.slug}`,
    keywords: [`online ${d.name} courses`, ...names.map((n) => `online ${n}`), `${d.name} universities`],
  });
}

export default async function Page({ params }) {
  const { domain } = await params;
  const domains = await getDomains();
  const d = domains.find((x) => x.slug === domain);
  if (!d) notFound();
  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${d.name} courses`,
    itemListElement: d.courses.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, url: absoluteUrl(`/course/${c.slug}`) })),
  };
  return (
    <>
      <JsonLd data={listLd} />
      <DomainClient domain={d} domains={domains.map(({ name, slug, courseCount }) => ({ name, slug, courseCount }))} />
    </>
  );
}
