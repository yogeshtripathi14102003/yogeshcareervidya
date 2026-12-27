// Home "courses" section: the list comes with the page (server), so the cards
// are in the HTML for Google and the section doesn't grow after it loads.
import CoursesClient from "./Getcourse";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

export default async function Getcourse() {
  const { ok, data } = await serverFetch(`${ENDPOINTS.course.short}?page=1&limit=200`, {
    next: { revalidate: 300 },
  });
  return <CoursesClient initialCourses={ok ? data?.courses || [] : []} />;
}
