"use client";
// Floating bar listing the universities picked to compare, with a "Compare now" link.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, GitCompareArrows } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useCompare } from "../compareStore.js";

export default function CompareTray({ courseSlug }) {
  const t = useT();
  const path = usePathname();
  const { list, remove, clear } = useCompare();
  if (!list.length || path?.startsWith("/compare")) return null;
  const href = `/compare?ids=${list.map((u) => u._id).join(",")}${courseSlug ? `&course=${courseSlug}` : ""}`;
  return (
    <div role="region" aria-label={t("Compare universities")} className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur sm:bottom-4 sm:left-1/2 sm:right-auto sm:w-[min(760px,94vw)] sm:-translate-x-1/2 sm:rounded-2xl sm:border">
      <div className="flex items-center gap-2">
        <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {list.map((u) => (
            <li key={u._id} className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 py-1 pl-2 pr-1 text-xs font-medium text-slate-700">
              <span className="max-w-[140px] truncate">{u.name}</span>
              <button type="button" onClick={() => remove(u._id)} aria-label={`${t("Remove")} ${u.name}`} className="rounded p-0.5 hover:bg-slate-200"><X size={12} /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={clear} className="hidden text-xs text-slate-500 hover:underline sm:block">{t("Clear")}</button>
        {list.length >= 2 ? (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--cv-primary)] px-3 py-2 text-xs font-bold text-white hover:opacity-90">
            <GitCompareArrows size={15} /> {t("Compare")} ({list.length})
          </Link>
        ) : (
          <span className="shrink-0 text-xs text-slate-500">{t("Add one more to compare")}</span>
        )}
      </div>
    </div>
  );
}
