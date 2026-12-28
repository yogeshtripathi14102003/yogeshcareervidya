"use client";
// Sticky section bar on the course page. A few sections are always shown (overview,
// universities, FAQ…); the rest are tabs: only the chosen one is on screen. The
// others stay in the HTML (display: none), so Google still reads every section.
//   <CourseTabs tabs={[{ id, label }]} active={id} onChange={setId} />
// Sections mark themselves with data-tab="<id>".
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";

export default function CourseTabs({ tabs, active, onChange }) {
  const t = useT();
  const barRef = useRef(null);
  const listRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    updateEdges();
    const el = listRef.current;
    el?.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el?.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges, tabs.length]);

  // keep the chosen tab in view inside the bar
  useEffect(() => {
    const btn = listRef.current?.querySelector(`[data-tab-btn="${active}"]`);
    btn?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  const choose = (id) => {
    onChange(id);
    // after the section is shown, bring it just below the bar
    requestAnimationFrame(() => {
      const target = document.querySelector(`[data-tab="${id}"]`);
      const bar = barRef.current;
      if (!target || !bar) return;
      const offset = bar.getBoundingClientRect().height + (parseFloat(getComputedStyle(bar).top) || 0) + 8;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
    });
  };

  const nudge = (dir) => listRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });

  if (tabs.length < 2) return null;
  return (
    <nav
      ref={barRef}
      aria-label={t("Course sections")}
      className="sticky top-[64px] z-40 mx-auto my-4 w-full max-w-[1800px] px-2 sm:px-4 lg:w-[95%]"
    >
      <div className="relative flex items-center rounded-xl border border-slate-100 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => nudge(-1)}
          aria-label={t("Previous sections")}
          className={`flex h-12 w-9 shrink-0 items-center justify-center text-[var(--cv-primary)] transition ${edges.left ? "opacity-100" : "pointer-events-none opacity-30"}`}
        >
          <ChevronLeft size={22} />
        </button>
        <div ref={listRef} role="tablist" className="flex min-w-0 flex-1 gap-1 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((tab) => {
            const on = tab.id === active;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={tab.id}
                data-tab-btn={tab.id}
                onClick={() => choose(tab.id)}
                className={`relative shrink-0 whitespace-nowrap px-3 py-3.5 text-sm transition sm:text-[15px] ${
                  on ? "font-bold text-slate-900" : "font-medium text-slate-500 hover:text-[var(--cv-primary)]"
                }`}
              >
                {t(tab.label)}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[var(--cv-primary)] transition ${on ? "opacity-100" : "opacity-0"}`}
                />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => nudge(1)}
          aria-label={t("More sections")}
          className={`flex h-12 w-9 shrink-0 items-center justify-center text-[var(--cv-primary)] transition ${edges.right ? "opacity-100" : "pointer-events-none opacity-30"}`}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </nav>
  );
}
