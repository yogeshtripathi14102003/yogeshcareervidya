import { buildMetadata, notFoundMetadata } from "@/lib/seo";
//   return {
//     title: "Our Mentors | CareerVidya",

//     description:
//       "Meet CareerVidya's expert mentors and counselors who guide students toward the right career path.",

import { serverFetch, resolveImageUrl } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

const SITE_URL = "https://careervidya.in";

async function getTeamMember(id) {
    try {
        const { ok, data } = await serverFetch(ENDPOINTS.content.teamById(id), {
            next: { revalidate: 300 },
        });
        if (!ok || !data) return null;
        return data.data || data;
    } catch (error) {
        console.error("Error fetching team member:", error);
        return null;
    }
}

export async function generateMetadata({ params }) {
    const { id } = await params;
    const member = await getTeamMember(id);
    if (!member) return notFoundMetadata("Team Member");

    const name = member.name || "Expert Counsellor";
    const designation = member.designation || "Expert Counsellor";
    return buildMetadata({
        title: `${name} – ${designation}`,
        description: `Book a consultation with ${name}, ${designation} at CareerVidya, with ${member.experience || 0}+ years of experience in career counselling.`,
        path: `/our-team/${id}`,
        image: member.image ? resolveImageUrl(member.image) : undefined,
        type: "profile",
    });
}

export default function TeamMemberLayout({ children }) {
    return children;
}