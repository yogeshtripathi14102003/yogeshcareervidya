"use client";
// Sticky "jump to section" menu for long admin forms. It reads the form's own
// section headings, so any long form gets it by wrapping:
//   <FormSectionNav><form>…<h2>Overview</h2>…</form></FormSectionNav>
// Shows where you are, lets you jump anywhere, and has "back to top".
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ListTree } from "lucide-react";

const clean = (s) => String(s || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();

export default function FormSectionNav({ children, selector = "h2, h3", minSections = 4, title = "Sections" }) {
  const box = useRef(null);
  const [items, setItems] = useState([]);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);

  // Find headings (again when the form changes, e.g. a section is added).
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const scan = () => {
      const found = [...root.querySelectorAll(selector)]
        .filter((h) => h.offsetParent !== null && clean(h.textContent))
        .map((h, i) => {
          if (!h.id) h.id = `form-sec-${i}-${clean(h.textContent).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}`;
          h.style.scrollMarginTop = "5.5rem";
          return { id: h.id, label: clean(h.textContent) };
        });
      setItems((prev) => (prev.map((p) => p.id).join() === found.map((f) => f.id).join() ? prev : found));
    };
    scan();
    const mo = new MutationObserver(() => requestAnimationFrame(scan));
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [selector]);

  // Highlight the section on screen.
  useEffect(() => {
    if (!items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-80px 0px -65% 0px" }
    );
    items.forEach((it) => {
      const el = document.getElementById(it.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [items]);

  const jump = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setOpen(false);
  };
  const show = items.length >= minSections;
  const nav = (
    <ol className="space-y-0.5">
      {items.map((it, i) => (
        <li key={it.id}>
          <button type="button" onClick={() => jump(it.id)} aria-current={active === it.id ? "true" : undefined} className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${active === it.id ? "bg-[var(--cv-primary)]/10 font-semibold text-[var(--cv-primary)]" : "text-slate-600 hover:bg-slate-100"}`}>
            <span className="w-5 shrink-0 text-right text-slate-400">{i + 1}.</span>
            <span className="line-clamp-2">{it.label}</span>
          </button>
        </li>
      ))}
    </ol>
  );

  return (
    <div className={show ? "lg:grid lg:grid-cols-[1fr_220px] lg:gap-5" : ""}>
      <div ref={box} className="min-w-0">{children}</div>
      {show && (
        <>
          <aside className="hidden lg:block" aria-label={title}>
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <p className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wide text-slate-400"><ListTree size={13} /> {title} ({items.length})</p>
              {nav}
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="mt-1 flex w-full items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100"><ArrowUp size={13} /> Back to top</button>
            </div>
          </aside>
          <div className="fixed bottom-4 right-4 z-40 lg:hidden">
            {open && <div className="mb-2 max-h-[60vh] w-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">{nav}</div>}
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="ml-auto flex items-center gap-1.5 rounded-full bg-[var(--cv-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-lg">
              <ListTree size={16} /> {title}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
