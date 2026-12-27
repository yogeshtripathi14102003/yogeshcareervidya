"use client";
// Home page popups and the social bar. They show nothing at first, so they
// are loaded after the page instead of slowing down its first paint.
import dynamic from "next/dynamic";
import { useAfterLoad } from "@/hooks/useAfterLoad.js";

const QueryPopup = dynamic(() => import("./QueryPopup"), { ssr: false });
const SocialSidebar = dynamic(() => import("./SocialSidebar"), { ssr: false });
const CareervidyaFormModal = dynamic(() => import("./CareervidyaFormModal"), { ssr: false });

export default function HomeExtras() {
  const ready = useAfterLoad();
  if (!ready) return null;
  return (
    <>
      <QueryPopup />
      <SocialSidebar />
      <CareervidyaFormModal />
    </>
  );
}
