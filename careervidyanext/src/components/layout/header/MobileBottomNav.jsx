"use client";
// Phone/tablet bottom bar (below 1024px): Home · Offers · Tools · Profile.
// Search and Login live here instead of the header on small screens.
// Tools opens a small sheet; Profile opens the dashboard, or the login dialog when signed out.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgePercent, BarChart3, Calculator, GitCompareArrows, Home, LayoutGrid, Search, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";

const TOOLS = [
  { href: "/search", label: "Search courses", hint: "Courses, universities, specializations", icon: Search },
  { href: "/find-your-best-fit-university", label: "Compare in 2 mins", hint: "Get universities that suit you", icon: BarChart3, badge: "AI-Powered" },
  { href: "/emi-calculator", label: "EMI & ROI calculator", hint: "Monthly EMI and payback", icon: Calculator },
  { href: "/compare", label: "Compare universities", hint: "Fees, approvals, side by side", icon: GitCompareArrows },
];

function Item({ icon: Icon, label, active, href, onClick }) {
  const cls = `flex flex-col items-center justify-center gap-1 py-2 text-[11.5px] transition ${active ? "font-semibold text-[var(--cv-primary)]" : "font-medium text-slate-700 hover:text-slate-900"}`;
  const inner = (
    <>
      <Icon size={22} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
      <span>{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls} aria-current={active ? "page" : undefined}>{inner}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-pressed={active}>{inner}</button>
  );
}

function ToolsSheet({ open, onClose }) {
  const t = useT();
  useLockBodyScroll(open);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[10001] bg-slate-900/50 backdrop-blur-[2px] lg:hidden" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Tools")}
        onClick={(e) => e.stopPropagation()}
        className="cv-sheet-up absolute inset-x-0 bottom-0 rounded-t-3xl bg-white px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-3 shadow-2xl"
      >
        <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-slate-200" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between">
          <p className="text-base font-bold text-slate-900">{t("Tools")}</p>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600" aria-label={t("Close")}>
            <X size={16} />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2.5">
          {TOOLS.map(({ href, label, hint, icon: Icon, badge }) => (
            <li key={href}>
              <Link href={href} onClick={onClose} className="relative flex h-full flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 transition active:scale-[0.98] hover:border-[var(--cv-primary)]">
                {badge && <span className="absolute right-2 top-2 rounded bg-red-600 px-1.5 py-[1px] text-[9px] font-bold uppercase text-white">{t(badge)}</span>}
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cv-primary-light,#eef4ff)] text-[var(--cv-primary)]"><Icon size={20} aria-hidden="true" /></span>
                <span className="text-sm font-semibold leading-tight text-slate-900">{t(label)}</span>
                <span className="text-[11px] leading-snug text-slate-500">{t(hint)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function MobileBottomNav() {
  const t = useT();
  const pathname = usePathname() || "/";
  const { user, dashboardPath } = useAuth();
  const { openAuth } = useAuthDialog();
  const [tools, setTools] = useState(false);
  useEffect(() => setTools(false), [pathname]);

  // Lets the page leave room for the bar and lift floating buttons above it (headr.css).
  useEffect(() => {
    document.body.classList.add("has-bottom-nav");
    return () => document.body.classList.remove("has-bottom-nav");
  }, []);

  const onTool = TOOLS.some((x) => pathname.startsWith(x.href));
  return (
    <>
      <ToolsSheet open={tools} onClose={() => setTools(false)} />
      <nav
        className="cv-bottom-nav fixed inset-x-0 bottom-0 z-[10002] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur lg:hidden"
        aria-label={t("Quick menu")}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          <Item icon={Home} label={t("Home")} href="/" active={pathname === "/" && !tools} />
          <Item icon={BadgePercent} label={t("Offers")} href="/coupons" active={pathname.startsWith("/coupons") && !tools} />
          <Item icon={LayoutGrid} label={t("Tools")} onClick={() => setTools((v) => !v)} active={tools || onTool} />
          {user ? (
            <Item icon={UserRound} label={t("Profile")} href={dashboardPath} active={pathname.startsWith(dashboardPath) && dashboardPath !== "/"} />
          ) : (
            <Item icon={UserRound} label={t("Profile")} onClick={() => openAuth()} active={false} />
          )}
        </div>
      </nav>
    </>
  );
}
