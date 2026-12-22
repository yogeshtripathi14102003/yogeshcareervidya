import { pageMetadata } from "@/lib/seo";
import AboutContent from "./AboutContent";

export const metadata = pageMetadata("/about-us");

export default function AboutUsPage() {
  return <AboutContent />;
}