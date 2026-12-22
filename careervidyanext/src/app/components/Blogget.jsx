"use client";
// Blog sidebar: the site-wide enquiry form in a sticky card.
import { EnquiryForm } from "@/features/enquiry";
import { useT } from "@/context/PreferencesContext.jsx";

export default function QueryForm() {
  const t = useT();
  return (
    <div className="sticky top-24 rounded-xl bg-white p-6 shadow-xl">
      <h3 className="mb-4 text-xl font-bold text-primary">{t("Free Career Counselling")}</h3>
      <EnquiryForm source="blog-sidebar" compact />
    </div>
  );
}
