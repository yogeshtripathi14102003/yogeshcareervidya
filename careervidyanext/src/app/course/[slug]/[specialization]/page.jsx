// /course/<course>/<specialization> — e.g. /course/online-mba-1/marketing-management.
// Everything on it comes from the catalog: the specialization's own content and page
// sections, the universities teaching it (with fees), coupons, related articles.
import { notFound } from "next/navigation";
import { buildMetadata, excerpt, notFoundMetadata, absoluteUrl } from "@/lib/seo";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import JsonLd from "@/components/seo/JsonLd.jsx";
import { shortCourse } from "@/features/catalog/format.js";
import SpecializationDetail from "./SpecializationDetail.jsx";

export const revalidate = 300;
export const dynamicParams = true;

async function getData(course, slug) {
  const { ok, data } = await serverFetch(ENDPOINTS.catalog.specialization(course, slug), { next: { revalidate: 300 } });
  return ok ? data?.data || null : null;
}

export async function generateStaticParams() {
  const { ok, data } = await serverFetch(ENDPOINTS.catalog.specializationPaths, { next: { revalidate: 3600 } }).catch(() => ({ ok: false }));
  // Pre-build only the most popular pages; the rest are built on first visit and cached (ISR).
  return ok ? (data?.data || []).slice(0, 60).map((p) => ({ slug: p.course, specialization: p.slug })) : [];
}

const titleOf = (d) => `${shortCourse(d.course.name)} in ${d.specialization.name}`;

export async function generateMetadata({ params }) {
  const { slug, specialization } = await params;
  const d = await getData(slug, specialization);
  if (!d) return notFoundMetadata("Specialization");
  const s = d.specialization;
  const name = titleOf(d);
  return buildMetadata({
    title: s.seo?.title || `${name}: Fees, Universities, Syllabus & Jobs`,
    description:
      s.seo?.description ||
      excerpt(s.shortDescription || s.description) ||
      `${name}: compare ${d.universities.length} universities, fees, eligibility, career roles and salary. Free counselling from CareerVidya.`,
    path: `/course/${slug}/${specialization}`,
    image: s.image || d.course.logo,
    keywords: s.seo?.keywords?.length ? s.seo.keywords : [name, `${name} online`, `${name} fees`, `${s.name} specialization`, `${shortCourse(d.course.name)} ${s.name}`],
  });
}

export default async function Page({ params }) {
  const { slug, specialization } = await params;
  const d = await getData(slug, specialization);
  if (!d) notFound();
  const s = d.specialization;
  const url = `/course/${slug}/${specialization}`;
  const fees = d.universities.map((u) => u.fees?.amount).filter((n) => n != null);

  const courseLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: titleOf(d),
    description: excerpt(s.shortDescription || s.description, 300) || `${titleOf(d)} from top universities in India.`,
    url: absoluteUrl(url),
    provider: { "@type": "Organization", name: "CareerVidya", sameAs: absoluteUrl("/") },
    ...(fees.length && { offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: Math.min(...fees), highPrice: Math.max(...fees), offerCount: fees.length } }),
    ...(d.universities.length && {
      hasCourseInstance: d.universities.slice(0, 10).map((u) => ({ "@type": "CourseInstance", courseMode: u.mode || "Online", ...(u.duration && { courseWorkload: u.duration }), instructor: { "@type": "CollegeOrUniversity", name: u.name, url: absoluteUrl(`/university/${u.slug}`) } })),
    }),
  };
  const faqLd = s.faqs?.length
    ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }
    : null;

  return (
    <>
      <JsonLd data={courseLd} />
      {faqLd && <JsonLd data={faqLd} />}
      <SpecializationDetail data={d} />
    </>
  );
}
