"use client";
// Floating WhatsApp/call buttons and the chat bot: loaded after the page,
// so their code is not part of the first download.
import dynamic from "next/dynamic";
import { useAfterLoad } from "@/hooks/useAfterLoad.js";

const FloatingButtons = dynamic(() => import("@/app/components/FloatingButtons"), { ssr: false });
const ChatbotFloating = dynamic(() => import("@/app/components/ChatbotFloating"), { ssr: false });

export default function SiteExtras(props) {
  const ready = useAfterLoad();
  if (!ready) return null;
  return (
    <>
      <FloatingButtons {...props} />
      <ChatbotFloating />
    </>
  );
}
