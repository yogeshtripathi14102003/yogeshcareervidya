"use client";
// Admin · design a course or university page: /admin/catalog/page-builder?kind=course&id=…
// Sections + block order + SEO, previewed live; nothing changes on the site until Save.
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, Save } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, PageHeader } from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { catalogService } from "@/services";
import PageBuilder, { preparePage } from "@/features/catalog/admin/PageBuilder.jsx";
import { Area, Lines, Text } from "@/features/catalog/admin/fields.jsx";

const PUBLIC_URL = { course: (s) => `/course/${s}`, university: (s) => `/university/${s}` };

function SeoPanel({ value, onChange, name }) {
  const seo = value.seo || {};
  const set = (p) => onChange({ ...value, seo: { ...seo, ...p } });
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:grid-cols-2">
      <Text label="SEO title" value={seo.title} onChange={(v) => set({ title: v })} maxLength={70} hint={`${(seo.title || "").length}/70 — empty = automatic (“${name}: Fees, …”)`} />
      <Lines label="SEO keywords" value={seo.keywords || []} onChange={(v) => set({ keywords: v })} rows={3} />
      <Area label="SEO description" value={seo.description} onChange={(v) => set({ description: v })} maxLength={170} rows={3} hint={`${(seo.description || "").length}/170 — shown in Google results`} />
      <Lines label="Other names people search for" value={value.aliases || []} onChange={(v) => onChange({ ...value, aliases: v })} rows={3} hint="One per line — e.g. MBA, Master of Business Administration. Used by site search." />
    </div>
  );
}

function BuilderInner() {
  const params = useSearchParams();
  const kind = params.get("kind") === "university" ? "university" : "course";
  const id = params.get("id") || "";
  const q = useApiQuery(["admin", "catalog", "page", kind, id], () => catalogService.admin.page(kind, id), { enabled: /^[a-f\d]{24}$/i.test(id) });
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (q.data && !draft) {
      const v = { sections: q.data.sections || [], layout: q.data.layout || [], seo: q.data.seo || {}, aliases: q.data.aliases || [] };
      setDraft(v);
      setSaved(JSON.stringify(v));
    }
  }, [q.data, draft]);

  const dirty = useMemo(() => draft && JSON.stringify(draft) !== saved, [draft, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => (e.preventDefault(), (e.returnValue = ""));
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useApiMutation((body) => catalogService.admin.savePage(kind, id, body), {
    success: "Page saved — it is live now",
    invalidate: [["admin", "catalog", "page", kind, id]],
    onSuccess: () => {
      setSaved(JSON.stringify(draft));
      setErrors({});
    },
  });

  const onSave = () => {
    const { sections, layout, errors: errs } = preparePage(kind, draft);
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Some sections are incomplete — they are marked red");
    const clean = (arr) => (arr || []).map((s) => s.trim()).filter(Boolean);
    save.mutate({ sections, layout, seo: { title: draft.seo?.title || "", description: draft.seo?.description || "", keywords: clean(draft.seo?.keywords) }, aliases: clean(draft.aliases) });
  };

  if (!/^[a-f\d]{24}$/i.test(id)) return <p className="p-6 text-sm text-slate-500">Open a page from <Link href="/admin/catalog?tab=pages" className="text-[var(--cv-primary)] underline">Catalog → Design pages</Link>.</p>;
  if (q.isError) return <p className="p-6 text-sm text-rose-600">Could not load this page.</p>;
  if (!draft) return <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Design: ${q.data.name}`}
        subtitle={`${kind === "course" ? "Course" : "University"} page · changes show on the website only after you save`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/catalog?tab=pages"><ActionButton icon={ArrowLeft}>Back</ActionButton></Link>
            <a href={PUBLIC_URL[kind](q.data.slug)} target="_blank" rel="noreferrer"><ActionButton icon={ExternalLink}>Live page</ActionButton></a>
            <ActionButton icon={Save} variant="primary" disabled={!dirty || save.isPending} onClick={onSave}>{save.isPending ? "Saving…" : dirty ? "Save changes" : "Saved"}</ActionButton>
          </div>
        }
      />
      {dirty && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">You have unsaved changes. Check the preview, then press “Save changes”.</p>}
      <PageBuilder kind={kind} value={draft} onChange={setDraft} errors={errors} />
      <SeoPanel value={draft} onChange={setDraft} name={q.data.name} />
    </div>
  );
}

export default function PageBuilderPage() {
  return (
    <Suspense fallback={null}>
      <BuilderInner />
    </Suspense>
  );
}
