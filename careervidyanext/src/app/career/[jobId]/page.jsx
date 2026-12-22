import { buildMetadata, excerpt, notFoundMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/api/serverFetch.js";
import JobDetailClient from "@/app/career/JobDetailClient.jsx";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

async function getJobData(jobId) {
  const { ok, data } = await serverFetch(ENDPOINTS.careers.jobById(jobId), {
    next: { revalidate: 120 },
  });
  if (!ok) return null;
  return data?.data || null;
}

export async function generateMetadata({ params }) {
  const { jobId } = await params;
  const job = await getJobData(jobId);
  if (!job) return notFoundMetadata("Job");

  return buildMetadata({
    title: `${job.title} – Careers`,
    description: excerpt(job.description) || `${job.title} opening at CareerVidya${job.location ? `, ${job.location}` : ""}.`,
    path: `/career/${jobId}`,
  });
}

export default async function JobDetailPage({ params }) {
  const { jobId } = await params;
  const job = await getJobData(jobId);

  if (!job) return notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "JobPosting",
            title: job.title,
            description: job.description,
            datePosted: job.createdAt,
            employmentType: "FULL_TIME",
            hiringOrganization: {
              "@type": "Organization",
              name: "Career Vidya Edu-Tech Private Limited",
            },
            jobLocation: job.location
              ? {
                  "@type": "Place",
                  address: { "@type": "PostalAddress", addressLocality: job.location },
                }
              : undefined,
          }),
        }}
      />
      <JobDetailClient job={job} />
    </>
  );
}
