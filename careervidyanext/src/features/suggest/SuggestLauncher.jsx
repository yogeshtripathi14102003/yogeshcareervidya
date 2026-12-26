"use client";
// Header button "AI-Powered · Compare in 2 mins": opens the "Suggest me a university"
// questionnaire page (src/app/find-your-best-fit-university).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Zap } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";

export const SUGGEST_PAGE = "/find-your-best-fit-university";

/** `compact` = smaller, for the mobile header. */
export function SuggestButton({ compact = false }) {
  const t = useT();
  const pathname = usePathname();
  if (pathname === SUGGEST_PAGE) return null; // already on the form
  return (
    <Link
      href={SUGGEST_PAGE}
      prefetch={false}
      className={`${compact ? "" : "cv-suggest-btn "}relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-blue-100 bg-blue-50 font-semibold text-[var(--cv-primary)] no-underline transition hover:border-blue-200 hover:bg-blue-100 ${compact ? "px-2.5 py-1.5 text-xs" : "mt-2 px-3.5 py-2 text-sm"}`}
    >
      <span className={`absolute left-1/2 -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-md bg-red-600 px-1.5 py-[1px] text-[10px] font-bold uppercase leading-4 text-white shadow-sm ${compact ? "hidden" : "-top-3 inline-flex"}`}>
        <Zap size={10} fill="currentColor" aria-hidden="true" /> {t("AI-Powered")}
      </span>
      <BadgeCheck size={compact ? 16 : 18} className="fill-emerald-500 text-white" aria-hidden="true" />
      {compact ? t("Compare") : (
        <>
          <span className="cv-suggest-long">{t("Compare in 2 mins")}</span>
          <span className="cv-suggest-short">{t("Compare")}</span>
        </>
      )}
    </Link>
  );
}

export default SuggestButton;
