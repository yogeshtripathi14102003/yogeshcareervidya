"use client";
// Page builder output. Admins add blocks (text, list, cards, table, FAQ, steps, stats,
// image + text, video, call to action) to any course / university / specialization page;
// this renders them — on the live page and in the admin's preview before saving.
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { cleanHtml } from "@/lib/cleanHtml.js";
import { assetUrl } from "@/lib/api/assets.js";
import { useAuthDialog } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";

// The server sanitizes on save; this also protects the admin preview of unsaved text.
const safe = (html) =>
  cleanHtml(String(html || ""))
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*(javascript|data):[^"']*\2/gi, '$1="#"');

const Html = ({ html, className = "" }) => <div className={`cv-prose ${className}`} dangerouslySetInnerHTML={{ __html: safe(html) }} />;

const youtubeEmbed = (url = "") => {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  const v = url.match(/vimeo\.com\/(\d+)/);
  return v ? `https://player.vimeo.com/video/${v[1]}` : "";
};

function Faq({ items = [] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {items.map((f, i) => (
        <div key={i}>
          <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-slate-900">
            {f.q}
            <ChevronDown size={18} className={`shrink-0 transition ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && <Html html={f.a} className="px-4 pb-4 text-sm text-slate-600" />}
        </div>
      ))}
    </div>
  );
}

function Cta({ data }) {
  const t = useT();
  const { openAuth } = useAuthDialog();
  const label = data.buttonLabel || (data.action === "counselling" ? t("Get free counselling") : t("Apply now"));
  const btn = "inline-flex rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[var(--cv-primary)] hover:opacity-90";
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[var(--cv-primary)] p-6 text-white sm:flex-row sm:items-center">
      <div>
        <p className="text-lg font-bold">{data.heading}</p>
        {data.text && <p className="mt-1 text-sm opacity-90">{data.text}</p>}
      </div>
      {data.action === "link" && data.link ? (
        <Link href={data.link} className={btn}>{label}</Link>
      ) : data.action === "counselling" ? (
        <Link href="/counselling" className={btn}>{label}</Link>
      ) : (
        <button type="button" onClick={() => openAuth({ mode: "register" })} className={btn}>{label}</button>
      )}
    </div>
  );
}

const BLOCKS = {
  richText: ({ data }) => <Html html={data.html} className="text-slate-700" />,
  list: ({ data }) => {
    const Tag = data.style === "number" ? "ol" : "ul";
    return (
      <Tag className={`grid gap-2 sm:grid-cols-2 ${data.style === "number" ? "list-decimal pl-5" : ""}`}>
        {(data.items || []).map((x, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
            {data.style !== "number" && (data.style === "bullet" ? <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cv-primary)]" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />)}
            <span>{x}</span>
          </li>
        ))}
      </Tag>
    );
  },
  cards: ({ data }) => (
    <div className={`grid gap-4 sm:grid-cols-2 ${({ 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" })[data.columns || 3]}`}>
      {(data.items || []).map((c, i) => {
        const img = assetUrl(c.image);
        const body = (
          <div className="h-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {img && <div className="relative mb-3 h-32 overflow-hidden rounded-xl bg-slate-100"><Image src={img} alt="" fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover" unoptimized={img.startsWith("/uploads/")} /></div>}
            {c.title && <p className="font-semibold text-slate-900">{c.title}</p>}
            {c.text && <Html html={c.text} className="mt-1 text-sm text-slate-600" />}
          </div>
        );
        return c.link ? <Link key={i} href={c.link} className="block transition hover:-translate-y-0.5">{body}</Link> : <div key={i}>{body}</div>;
      })}
    </div>
  ),
  table: ({ data }) => (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-700">
          <tr>{(data.columns || []).map((c, i) => <th key={i} scope="col" className="px-4 py-2.5 font-semibold">{c}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {(data.rows || []).map((r, i) => (
            <tr key={i}>{(data.columns || []).map((_, j) => <td key={j} className="px-4 py-2.5 text-slate-700">{r[j] || ""}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
  faq: ({ data }) => <Faq items={data.items} />,
  steps: ({ data }) => (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(data.items || []).map((s, i) => (
        <li key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--cv-primary)] text-sm font-bold text-white">{i + 1}</span>
          <p className="mt-2 font-semibold text-slate-900">{s.title}</p>
          {s.text && <Html html={s.text} className="mt-1 text-sm text-slate-600" />}
        </li>
      ))}
    </ol>
  ),
  stats: ({ data }) => (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {(data.items || []).map((s, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <dd className="text-2xl font-extrabold text-[var(--cv-primary)]">{s.value}</dd>
          <dt className="mt-1 text-xs font-medium text-slate-500">{s.label}</dt>
        </div>
      ))}
    </dl>
  ),
  imageText: ({ data }) => {
    const img = assetUrl(data.image);
    return (
      <div className={`flex flex-col gap-6 md:items-center ${data.imagePosition === "right" ? "md:flex-row-reverse" : "md:flex-row"}`}>
        {img && <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100 md:w-2/5"><Image src={img} alt="" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" unoptimized={img.startsWith("/uploads/")} /></div>}
        <Html html={data.html} className="flex-1 text-slate-700" />
      </div>
    );
  },
  video: ({ data, title }) => {
    const src = youtubeEmbed(data.url);
    return src ? (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
        <iframe src={src} title={title || "Video"} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
      </div>
    ) : null;
  },
  cta: ({ data }) => <Cta data={data} />,
};

/** One section block. */
export function Section({ section }) {
  const Block = BLOCKS[section.type];
  if (!Block || section.visible === false) return null;
  return (
    <section id={section.id} aria-labelledby={section.title ? `${section.id}-title` : undefined} className="mx-auto my-8 w-full max-w-[1400px] scroll-mt-28 px-5 lg:w-[90%]">
      {section.title && section.type !== "cta" && (
        <header className="mb-4">
          <h2 id={`${section.id}-title`} className="text-xl font-bold text-slate-900 sm:text-2xl">{section.title}</h2>
          {section.subtitle && <p className="mt-1 text-sm text-slate-500">{section.subtitle}</p>}
        </header>
      )}
      <Block data={section.data || {}} title={section.title} />
    </section>
  );
}

/** All custom sections in order (used when a page has no saved layout). */
export default function SectionRenderer({ sections = [] }) {
  return sections.filter((s) => s.visible !== false).map((s) => <Section key={s.id} section={s} />);
}

/**
 * Orders built-in blocks and custom sections by the page's saved layout.
 *   builtIns: { overview: <Overview/>, fees: <Fees/>, … }  (key → element)
 *   layout:   [{ key, visible }]  — keys are built-in names or custom section ids
 * Anything not in the layout is shown after it, in its default order — so a new
 * built-in block or section never disappears just because the layout is older.
 */
export function orderPage({ builtIns = {}, sections = [], layout = [] }) {
  const custom = new Map(sections.map((s) => [s.id, s]));
  const used = new Set();
  const out = [];
  const render = (key) => {
    if (used.has(key)) return;
    used.add(key);
    if (custom.has(key)) out.push(<Section key={`s-${key}`} section={custom.get(key)} />);
    else if (builtIns[key] !== undefined) out.push(<div key={`b-${key}`} data-block={key}>{builtIns[key]}</div>);
  };
  for (const item of layout) {
    if (item.visible === false) {
      used.add(item.key);
      continue;
    }
    render(item.key);
  }
  for (const key of Object.keys(builtIns)) render(key);
  for (const s of sections) render(s.id);
  return out;
}
