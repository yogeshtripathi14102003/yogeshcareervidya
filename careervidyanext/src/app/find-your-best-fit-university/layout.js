import { pageMetadata } from "@/lib/seo";
import SiteShell from "@/components/layout/SiteShell.jsx";

export const metadata = pageMetadata("/find-your-best-fit-university");

export default function SuggestLayout({ children }) {
  return <SiteShell>{children}</SiteShell>;
}
