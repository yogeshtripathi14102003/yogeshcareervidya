"use client";
// Admin · add / edit a specialization: /admin/catalog/specialization?id=new | <id>
// Details + universities that teach it + page sections, with a full-page preview
// (the real public page, filled with what you typed) before saving.
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, Save } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, PageHeader } from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { catalogService } from "@/services";
import PageBuilder, { preparePage } from "@/features/catalog/admin/PageBuilder.jsx";
import { Area, Field, ImageInput, Lines, Pick, Repeater, Text, inputCls } from "@/features/catalog/admin/fields.jsx";
import MultiPick from "@/features/catalog/admin/MultiPick.jsx";
import SpecializationDetail from "@/app/course/[slug]/[specialization]/SpecializationDetail.jsx";

const RichText = dynamic(() => import("@/app/admin/components/RichTextField.jsx"), { ssr: false });
const toSlug = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
const EMPTY = {
  course: "", name: "", slug: "", shortDescription: "", description: "", image: "", duration: "", eligibility: "",
  careerRoles: [], skills: [], faqs: [], order: 0, status: "published", seo: { title: "", description: "", keywords: [] }, aliases: [],
  sections: [], layout: [], universityIds: [],
};
const TABS = [["details", "Details"], ["sections", "Page sections"], ["preview", "Full-page preview"]];

function EditorInner() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") || "new";
  const isNew = id === "new";
  const [tab, setTab] = useState("details");
  const [f, setF] = useState(null);
  const [saved, setSaved] = useState("");
  const [errors, setErrors] = useState({});
  const [sectionErrors, setSectionErrors] = useState({});
  const [slugTouched, setSlugTouched] = useState(!isNew); // new: URL follows the name until edited by hand
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const pickers = useApiQuery(["admin", "catalog", "pickers"], () => catalogService.admin.pickers());
  const doc = useApiQuery(["admin", "catalog", "specialization", id], () => catalogService.admin.specialization(id), { enabled: !isNew && /^[a-f\d]{24}$/i.test(id) });
  const offerings = useApiQuery(["admin", "catalog", "offerings", { course: f?.course }], () => catalogService.admin.offerings({ course: f.course }), { enabled: !!f?.course });

  useEffect(() => {
    if (f) return;
    if (isNew) {
      const v = { ...EMPTY, course: params.get("course") || "" };
      setF(v);
      setSaved(JSON.stringify(v));
    } else if (doc.data) {
      const d = doc.data;
      const v = {
        ...EMPTY, ...d, course: d.course?._id || d.course, seo: { ...EMPTY.seo, ...(d.seo || {}) },
        universityIds: (d.universityIds || []).map(String),
      };
      setF(v);
      setSaved(JSON.stringify(v));
    }
  }, [doc.data, isNew, f, params]);

  const dirty = useMemo(() => f && JSON.stringify(f) !== saved, [f, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => (e.preventDefault(), (e.returnValue = ""));
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const courses = pickers.data?.courses || [];
  const course = courses.find((c) => c._id === f?.course);
  const uniOptions = (offerings.data || []).filter((o) => o.university).map((o) => ({ value: String(o.university._id), label: o.university.name }));

  const save = useApiMutation((body) => catalogService.admin.saveSpecialization(isNew ? null : id, body), {
    success: isNew ? "Specialization created — its page is live" : "Saved — the page is updated",
    invalidate: [["admin", "catalog", "specializations"], ["admin", "catalog", "report"], ["admin", "catalog", "pickers"]],
    onSuccess: (r) => {
      setSaved(JSON.stringify(f));
      if (isNew && r?.data?._id) router.replace(`/admin/catalog/specialization?id=${r.data._id}`);
    },
  });

  const onSave = () => {
    const e = {};
    if (!f.course) e.course = "Choose the course";
    if (f.name.trim().length < 2) e.name = "Name is required";
    if (f.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) e.slug = "Lowercase letters, numbers and hyphens only";
    const page = preparePage("specialization", f);
    setErrors(e);
    setSectionErrors(page.errors);
    if (Object.keys(e).length) return setTab("details"), toast.error("Please fix the highlighted fields");
    if (Object.keys(page.errors).length) return setTab("sections"), toast.error("Some sections are incomplete — they are marked red");
    const clean = (a) => (a || []).map((x) => String(x).trim()).filter(Boolean);
    save.mutate({
      course: f.course, name: f.name.trim(), slug: f.slug || toSlug(f.name), shortDescription: f.shortDescription.trim(), description: f.description,
      image: f.image.trim(), duration: f.duration.trim(), eligibility: f.eligibility.trim(),
      careerRoles: f.careerRoles.filter((r) => r.role?.trim()).map((r) => ({ role: r.role.trim(), salary: (r.salary || "").trim() })),
      skills: clean(f.skills), faqs: f.faqs.filter((q) => q.question?.trim() && q.answer?.trim()),
      order: Number(f.order) || 0, status: f.status, aliases: clean(f.aliases),
      seo: { title: f.seo.title || "", description: f.seo.description || "", keywords: clean(f.seo.keywords) },
      sections: page.sections, layout: page.layout, universityIds: f.universityIds,
    });
  };

  if (!f) return <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />;

  // What the public page would get from the API, built from the form.
  const previewData = {
    specialization: { ...f, name: f.name || "Specialization name", slug: f.slug || toSlug(f.name) || "preview", sections: preparePage("specialization", f).sections, layout: preparePage("specialization", f).layout },
    course: { _id: f.course, name: course?.name || "Course", slug: course?.slug || "", level: course?.category || "", duration: "" },
    domain: null,
    universitiesConfirmed: false,
    universities: [],
    otherSpecializations: [],
    coupons: [],
    blogs: [],
  };
  const liveUrl = course?.slug && f.slug ? `/course/${course.slug}/${f.slug}` : "";

  return (
    <div className="space-y-4">
      <PageHeader
        title={isNew ? "New specialization" : `Edit: ${doc.data?.name || ""}`}
        subtitle={course ? `${course.name} · page ${liveUrl || "(set a name)"}` : "Choose a course, then fill in the details"}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/catalog?tab=specializations"><ActionButton icon={ArrowLeft}>Back</ActionButton></Link>
            {!isNew && liveUrl && f.status !== "draft" && <a href={liveUrl} target="_blank" rel="noreferrer"><ActionButton icon={ExternalLink}>Live page</ActionButton></a>}
            <ActionButton icon={Save} variant="primary" disabled={(!dirty && !isNew) || save.isPending} onClick={onSave}>{save.isPending ? "Saving…" : isNew ? "Create" : dirty ? "Save changes" : "Saved"}</ActionButton>
          </div>
        }
      />
      {dirty && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">Unsaved changes — check “Full-page preview”, then save.</p>}

      <div role="tablist" className="flex gap-1 border-b border-[var(--dash-border)]">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`border-b-2 px-3 py-2 text-sm font-semibold ${tab === k ? "border-[var(--cv-primary)] text-[var(--cv-primary)]" : "border-transparent text-slate-500"}`}>
            {l}{k === "sections" && Object.keys(sectionErrors).length ? " ⚠" : ""}
          </button>
        ))}
      </div>

      {tab === "details" && (
        <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Course" required error={errors.course}>
                <select value={f.course} onChange={(e) => set({ course: e.target.value, universityIds: [] })} className={inputCls}>
                  <option value="">Select…</option>
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </Field>
              <Text label="Specialization name" required value={f.name} error={errors.name} onChange={(v) => set({ name: v, ...(!slugTouched && { slug: toSlug(v) }) })} placeholder="Marketing Management" />
              <Text label="URL (slug)" value={f.slug} error={errors.slug} onChange={(v) => (setSlugTouched(true), set({ slug: toSlug(v) }))} hint={course ? `/course/${course.slug}/${f.slug || "…"}${!isNew ? " — changing it breaks old links" : ""}` : ""} />
              <Pick label="Status" value={f.status} onChange={(v) => set({ status: v })} options={[{ value: "published", label: "Live (shown on the website)" }, { value: "draft", label: "Draft (hidden)" }]} />
              <Text label="Duration" value={f.duration} onChange={(v) => set({ duration: v })} placeholder="2 years" />
              <Text label="Order in lists" type="number" value={f.order} onChange={(v) => set({ order: v })} />
            </div>
            <Area label="Short description (cards + Google)" value={f.shortDescription} onChange={(v) => set({ shortDescription: v })} rows={2} maxLength={400} hint={`${f.shortDescription.length}/400`} />
            <Field label="About this specialization"><RichText value={f.description} onChange={(v) => set({ description: v })} minHeight="200px" /></Field>
            <ImageInput label="Image (optional)" value={f.image} onChange={(v) => set({ image: v })} />
            <Area label="Eligibility" value={f.eligibility} onChange={(v) => set({ eligibility: v })} rows={2} maxLength={600} />
            <Repeater label="Career options & salary" items={f.careerRoles} onChange={(v) => set({ careerRoles: v })} blank={{ role: "", salary: "" }} addLabel="Add role" max={30}
              render={(r, setR) => (
                <div className="grid grid-cols-2 gap-2">
                  <Text label="Job role" value={r.role} onChange={(v) => setR({ role: v })} placeholder="Marketing Manager" />
                  <Text label="Average salary" value={r.salary} onChange={(v) => setR({ salary: v })} placeholder="₹6–12 LPA" />
                </div>
              )}
            />
            <Lines label="Skills you will learn" value={f.skills} onChange={(v) => set({ skills: v })} rows={4} />
            <Repeater label="FAQs" items={f.faqs} onChange={(v) => set({ faqs: v })} blank={{ question: "", answer: "" }} addLabel="Add FAQ" max={40}
              render={(q, setQ) => (
                <>
                  <Text label="Question" value={q.question} onChange={(v) => setQ({ question: v })} />
                  <Area label="Answer" value={q.answer} onChange={(v) => setQ({ answer: v })} rows={2} />
                </>
              )}
            />
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <MultiPick label="Universities that teach it" options={uniOptions} value={f.universityIds} onChange={(v) => set({ universityIds: v })} placeholder={f.course ? "Type a university…" : "Choose the course first"} />
              <p className="mt-2 text-[11px] text-slate-500">
                Only universities linked to {course?.name || "the course"} are listed.{" "}
                {f.course && uniOptions.length > 0 && f.universityIds.length < uniOptions.length && (
                  <button type="button" onClick={() => set({ universityIds: uniOptions.map((o) => o.value) })} className="font-semibold text-[var(--cv-primary)] hover:underline">Tick all {uniOptions.length}</button>
                )}
              </p>
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-bold text-slate-900">SEO & search</p>
              <Text label="SEO title" value={f.seo.title} onChange={(v) => set({ seo: { ...f.seo, title: v } })} maxLength={70} hint={`${(f.seo.title || "").length}/70 — empty = automatic`} />
              <Area label="SEO description" value={f.seo.description} onChange={(v) => set({ seo: { ...f.seo, description: v } })} rows={3} maxLength={170} hint={`${(f.seo.description || "").length}/170`} />
              <Lines label="SEO keywords" value={f.seo.keywords} onChange={(v) => set({ seo: { ...f.seo, keywords: v } })} rows={3} />
              <Lines label="Other names people search for" value={f.aliases} onChange={(v) => set({ aliases: v })} rows={3} hint="One per line — e.g. HR, HRM" />
            </div>
          </div>
        </div>
      )}

      {tab === "sections" && <PageBuilder kind="specialization" value={f} onChange={(v) => set({ sections: v.sections, layout: v.layout })} errors={sectionErrors} />}

      {tab === "preview" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <p className="border-b bg-amber-50 px-4 py-2 text-xs text-amber-800">Preview with your unsaved text. Universities, coupons and articles load from the saved data.</p>
          <div className="pointer-events-auto max-h-[75vh] overflow-y-auto">
            <SpecializationDetail data={previewData} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function SpecializationEditorPage() {
  return (
    <Suspense fallback={null}>
      <EditorInner />
    </Suspense>
  );
}
