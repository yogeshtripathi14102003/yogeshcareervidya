// Site-wide breadcrumb: visible trail + BreadcrumbList structured data.
// items: [{ name, path }] — the last item is the current page (path optional).
// Mobile: one line that scrolls sideways; middle items shrink, the current page
// is truncated with an ellipsis so the trail never wraps or overflows.
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { breadcrumbLd } from "@/lib/seo";
import JsonLd from "./JsonLd.jsx";

export default function Breadcrumbs({ items = [], className = "" }) {
  const trail = [{ name: "Home", path: "/" }, ...items.filter((i) => i?.name)];
  if (trail.length < 2) return null;
  const last = trail.length - 1;

  return (
    <>
      <JsonLd data={breadcrumbLd(trail.filter((it) => it.path))} />
      <nav aria-label="Breadcrumb" className={`w-full ${className}`}>
        <ol className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap py-1 text-xs text-slate-500 [scrollbar-width:none] sm:text-sm [&::-webkit-scrollbar]:hidden">
          {trail.map((it, i) => {
            const current = i === last;
            return (
              <li key={`${it.name}-${i}`} className={`flex items-center gap-1 ${current ? "min-w-0" : "shrink-0"}`}>
                {i > 0 && <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-slate-300" />}
                {current ? (
                  <span aria-current="page" title={it.name} className="block max-w-[60vw] truncate font-semibold text-[var(--cv-primary)] sm:max-w-md">
                    {it.name}
                  </span>
                ) : (
                  <Link href={it.path} className="flex items-center gap-1 rounded transition-colors hover:text-[var(--cv-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cv-primary)]">
                    {i === 0 && <Home size={13} aria-hidden="true" className="shrink-0" />}
                    <span>{it.name}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
