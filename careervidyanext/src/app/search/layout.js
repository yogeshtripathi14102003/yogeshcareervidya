import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/search");

export default function SearchLayout({ children }) {
  return children;
}
