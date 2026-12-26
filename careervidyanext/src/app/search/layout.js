import { pageMetadata } from "@/lib/seo";
import SiteShell from "@/components/layout/SiteShell.jsx";

export const metadata = pageMetadata("/search");

export default function SearchLayout({ children }) {
  return <SiteShell>{children}</SiteShell>;
}
