"use client";
// Admin · Catalog: everything that connects courses, universities, specializations,
// blogs and coupons — plus the page designer. Tab is kept in the URL (?tab=).
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/dashboard";
import CatalogOverview from "@/features/catalog/admin/CatalogOverview.jsx";
import DomainsAdmin from "@/features/catalog/admin/DomainsAdmin.jsx";
import SpecializationsAdmin from "@/features/catalog/admin/SpecializationsAdmin.jsx";
import LinksAdmin from "@/features/catalog/admin/LinksAdmin.jsx";
import BlogLinksAdmin from "@/features/catalog/admin/BlogLinksAdmin.jsx";
import PagesAdmin from "@/features/catalog/admin/PagesAdmin.jsx";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "pages", label: "Design pages" },
  { key: "specializations", label: "Specializations" },
  { key: "links", label: "University ↔ course" },
  { key: "domains", label: "Domains" },
  { key: "blogs", label: "Blog links" },
];

function CatalogInner() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "overview";
  const go = (key) => router.replace(`${pathname}?tab=${key}`, { scroll: false });
  return (
    <div className="space-y-5">
      <PageHeader title="Catalog" subtitle="Courses, universities, specializations, blogs and coupons — connected. Save once, every page updates." />
      <div role="tablist" aria-label="Catalog sections" className="flex gap-1 overflow-x-auto border-b border-[var(--dash-border)] [scrollbar-width:none]">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} className={`shrink-0 border-b-2 px-3 py-2 text-sm font-semibold ${tab === t.key ? "border-[var(--cv-primary)] text-[var(--cv-primary)]" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "overview" && <CatalogOverview onTab={go} />}
      {tab === "pages" && <PagesAdmin />}
      {tab === "specializations" && <SpecializationsAdmin />}
      {tab === "links" && <LinksAdmin />}
      {tab === "domains" && <DomainsAdmin />}
      {tab === "blogs" && <BlogLinksAdmin />}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={null}>
      <CatalogInner />
    </Suspense>
  );
}
