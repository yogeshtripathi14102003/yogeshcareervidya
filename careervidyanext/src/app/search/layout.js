import { pageMetadata } from "@/lib/seo";
import SearchPageClient from "./SearchPageClient";

export const metadata = pageMetadata("/search");

export default function Page() {
  return <SearchPageClient />;
}