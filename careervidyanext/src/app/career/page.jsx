import { pageMetadata } from "@/lib/seo";
import JobsClient from "@/app/career/JobsClient.jsx";
import { serverFetch } from "@/lib/api/serverFetch.js"; // 👈 adjust this path to wherever serverFetch.js actually lives
import { ENDPOINTS } from "@/lib/api/endpoints.js";

export const dynamic = "force-dynamic"; // ✅ build error fix

export const metadata = pageMetadata("/career");

// ✅ Uses the shared serverFetch utility so error handling,
// timeout, and env var checks are all centralized in one place.
async function getJobs() {
  const result = await serverFetch(ENDPOINTS.careers.jobs);

  if (!result.ok) {
    console.error("getJobs: failed to load jobs", result.status);
    return [];
  }

  const data = result.data;
  // Handles whichever shape the backend actually returns
  return data?.data || data?.jobs || (Array.isArray(data) ? data : []);
}

export default async function JobsPage() {
  const jobs = await getJobs();
  return <JobsClient initialJobs={jobs} />;
}