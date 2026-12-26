"use client";
// One search box for the whole site (header, search page, hero). Typing shows live
// suggestions (from the first letter) across courses, universities, specializations and articles;
// Enter opens the full results page. Keyboard: ↑ ↓ to move, Enter to open, Esc to close.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Building2, Clock, FileText, GraduationCap, Layers, Search, X } from "lucide-react";
import { useApiQuery, useDebounce } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import { TYPE_LABEL } from "../format.js";

const ICON = { course: GraduationCap, university: Building2, specialization: BookOpen, blog: FileText, domain: Layers };
const RECENT_KEY = "cv_recent_searches";

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").slice(0, 5);
  } catch {
    return [];
  }
};
const saveRecent = (q) => {
  try {
    const list = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
};

// variant "header": a compact box that opens the full /search page.
// live: the box drives the page it sits on (results update while typing, no dropdown).
export default function SearchBar({ variant = "header", initialQuery = "", domain = "", autoFocus = false, onSearch, placeholder, live = false }) {
  const t = useT();
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef(null);
  const formRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const [pos, setPos] = useState(null);
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState([]);
  const dq = useDebounce(q.trim(), 180);

  // Live mode: tell the page every (debounced) change, so results follow the typing.
  const lastSent = useRef(initialQuery.trim());
  // Take the query from outside (Back button, a link) — but not the echo of our own typing,
  // which would wipe letters typed while the page was catching up.
  useEffect(() => {
    if (live && initialQuery.trim() === lastSent.current) return;
    lastSent.current = initialQuery.trim();
    setQ(initialQuery);
  }, [initialQuery, live]);
  useEffect(() => {
    if (!live || dq === lastSent.current) return;
    lastSent.current = dq;
    onSearch?.(dq, { live: true });
  }, [live, dq, onSearch]);
  useEffect(() => {
    const close = (e) => !boxRef.current?.contains(e.target) && !listRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  // The list is drawn on top of the whole page (portal), so no page section can hide it.
  const isHeaderBox = variant === "header";
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = formRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      if (isHeaderBox) {
        const width = Math.min(460, vw * 0.92);
        setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.right - width, vw - width - 8)), width });
      } else setPos({ top: r.bottom + 8, left: r.left, width: r.width });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, isHeaderBox]);

  const suggest = useApiQuery(["catalog", "suggest", dq, domain], () => catalogService.suggest(dq, domain ? { domain } : {}), {
    enabled: open && dq.length >= 1,
    staleTime: 60 * 1000,
    placeholderData: (prev) => prev,
  });

  const items = useMemo(() => (dq.length >= 1 ? suggest.data?.results || [] : []), [dq, suggest.data]);
  const approximate = !!suggest.data?.approximate;
  const total = suggest.data?.counts ? Object.values(suggest.data.counts).reduce((a, b) => a + b, 0) : 0;

  const go = (query) => {
    const text = (query ?? q).trim();
    if (!text) return;
    saveRecent(text);
    setOpen(false);
    lastSent.current = text;
    if (onSearch) onSearch(text);
    else router.push(`/search?q=${encodeURIComponent(text)}${domain ? `&domain=${domain}` : ""}`);
  };
  const openItem = (item) => {
    saveRecent(q.trim() || item.title);
    setOpen(false);
    router.push(item.url);
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) openItem(items[active]);
      else go();
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const isHeader = variant === "header";
  if (isHeader) {
    // The header box is a doorway: search happens on its own page.
    return (
      <Link href="/search" className="main-search-bar" aria-label={t("Search courses and universities")} prefetch={false}>
        <span className="main-search-input flex items-center truncate whitespace-nowrap text-slate-400">{placeholder || t("Search courses, universities, specializations…")}</span>
        <span className="search-icon-btn" aria-hidden="true"><Search size={16} color="white" /></span>
      </Link>
    );
  }
  return (
    <div ref={boxRef} className={`relative ${isHeader ? "" : "w-full"}`}>
      <form
        ref={formRef}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className={isHeader ? "main-search-bar" : "flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2 shadow-sm focus-within:border-[var(--cv-primary)] focus-within:ring-2 focus-within:ring-[var(--cv-primary)]/20"}
      >
        {!isHeader && <Search size={20} className="shrink-0 text-slate-400" aria-hidden="true" />}
        <input
          ref={inputRef}
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(!live);
            setActive(-1);
          }}
          onFocus={() => {
            setRecent(readRecent());
            setOpen(!live);
          }}
          onKeyDown={onKey}
          placeholder={placeholder || t("Search courses, universities, specializations…")}
          aria-label={t("Search courses and universities")}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          className={isHeader ? "main-search-input" : "min-w-0 flex-1 bg-transparent py-1 text-base text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"}
        />
        {!isHeader && q && (
          <button type="button" onClick={() => (setQ(""), inputRef.current?.focus())} aria-label={t("Clear")} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X size={16} />
          </button>
        )}
        <button type="submit" className={isHeader ? "search-icon-btn" : "rounded-xl bg-[var(--cv-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"} aria-label={t("Search")}>
          {isHeader ? <Search size={16} color="white" /> : t("Search")}
        </button>
      </form>

      {open && pos && typeof document !== "undefined" && createPortal(
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width, maxHeight: `min(70vh, calc(100vh - ${Math.round(pos.top) + 12}px))`, zIndex: 10000 }}
          className="overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-xl"
        >
          {dq.length < 1 ? (
            recent.length > 0 ? (
              <div className="p-1">
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t("Recent searches")}</p>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {recent.map((r) => (
                    <button key={r} type="button" onClick={() => (setQ(r), go(r))} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200">
                      <Clock size={12} /> {r}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="px-3 py-3 text-sm text-slate-500">{t("Type any course, university, specialization or topic — even a few letters.")}</p>
            )
          ) : items.length ? (
            <>
              {approximate && <p className="px-2 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-600">{t("No exact match — closest results")}</p>}
              <ul>
                {items.map((it, i) => {
                  const Icon = ICON[it.type] || Search;
                  return (
                    <li key={`${it.type}-${it.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                      <button
                        type="button"
                        onMouseEnter={() => setActive(i)}
                        onClick={() => openItem(it)}
                        className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left ${i === active ? "bg-slate-100" : "hover:bg-slate-50"}`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--cv-primary)]/10 text-[var(--cv-primary)]"><Icon size={16} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-900">{it.title}</span>
                          {it.subtitle && <span className="block truncate text-xs text-slate-500">{it.subtitle}</span>}
                        </span>
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">{t(TYPE_LABEL[it.type])}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button type="button" onClick={() => go()} className="mt-1 w-full rounded-xl border-t border-slate-100 px-2 py-2 text-center text-sm font-semibold text-[var(--cv-primary)] hover:bg-slate-50">
                {t("See all {n} results for “{q}”", { n: total, q: q.trim() })}
              </button>
            </>
          ) : suggest.isFetching ? (
            <p className="px-3 py-4 text-center text-sm text-slate-400">{t("Searching…")}</p>
          ) : (
            <div className="px-3 py-4 text-center text-sm text-slate-500">
              {t("No match for “{q}”.", { q: q.trim() })}{" "}
              <Link href="/counselling" onClick={() => setOpen(false)} className="font-semibold text-[var(--cv-primary)] hover:underline">{t("Ask a counsellor")}</Link>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
