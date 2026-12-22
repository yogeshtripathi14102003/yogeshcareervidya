import { pageMetadata } from "@/lib/seo";
//updated blog 
import BlogList from "@/features/blog/components/BlogList.jsx";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { BLOG_PAGE_SIZE } from "@/features/blog/constants/blogConstants.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

async function fetchInitialBlogs() {
  try {
    const res = await serverFetch(`${ENDPOINTS.blog.root}?page=1&limit=${BLOG_PAGE_SIZE}`, {
      next: { revalidate: 60 },
    });
    return res?.data || { success: true, data: [], total: 0, totalPages: 1 };
  } catch (error) {
    console.error("Error fetching blogs:", error);
    return { success: false, data: [], total: 0, totalPages: 1 };
  }
}

export const metadata = pageMetadata("/blog");
export default async function BlogPage() {
  const initialData = await fetchInitialBlogs();
  return <BlogList initialData={initialData} />;
}