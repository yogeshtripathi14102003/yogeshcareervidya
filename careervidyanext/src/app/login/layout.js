import { pageMetadata } from "@/lib/seo";
// Login is a transactional app page, not content — standard practice to
// keep account/auth pages out of search results.
export const metadata = pageMetadata("/login");

export default function LoginLayout({ children }) {
  return children;
}
