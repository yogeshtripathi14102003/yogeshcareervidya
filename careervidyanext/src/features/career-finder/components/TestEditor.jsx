"use client";
// Admin editor for one Career Finder test.
//  1. Details: title, card text, look, time, order, on/off.
//  2. Result paths: the outcomes (e.g. after 12th: Engineering, Medical, Commerce…),
//     each with why it fits, careers and courses (optionally linked to a course page).
//  3. Questions: each answer option gives points to one or more paths. The path with
//     the highest share of points becomes the student's best match.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ExternalLink, FileDown, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiQuery } from "@/hooks";
import { assessmentService } from "@/services";
import { TEMPLATES } from "../templates.js";

const uid = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const COLORS = ["#1d4ed8", "#059669", "#b45309", "#7c3aed", "#db2777", "#0891b2", "#c2410c", "#4d7c0f"];

const blankOption = () => ({ text: "", scores: {} });
const blankQuestion = () => ({ text: "", hint: "", section: "", multiple: false, options: [blankOption(), blankOption()] });
const blankResult = (i = 0) => ({ key: uid(), name: "", summary: "", careers: [], courses: [], courseSlugs: [], color: COLORS[i % COLORS.length] });
const blankTest = () => ({
  title: "",
  slug: "",
  description: "",
  audience: "",
  theme: "blue",
  durationMin: 10,
  order: 0,
  isActive: true,
  resultIntro: "",
  results: [blankResult(0), blankResult(1)],
  questions: [blankQuestion()],
});

// Mongo Maps arrive as plain objects; make sure every option has a scores object.
const fromServer = (a) => ({
  ...blankTest(),
  ...a,
  results: (a.results || []).map((r) => ({ ...blankResult(), ...r, courseSlugs: (r.courses || []).map((_, i) => r.courseSlugs?.[i] || "") })),
  questions: (a.questions || []).map((q) => ({ ...q, options: (q.options || []).map((o) => ({ ...o, scores: { ...(o.scores || {}) } })) })),
});

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary)]/15";

export default function TestEditor({ id }) {
  const router = useRouter();
  const isNew = !id || id === "new";
  const [form, setForm] = useState(blankTest);
  const [loaded, setLoaded] = useState(isNew);
  const [saving, setSaving] = useState(false);
  const [openQ, setOpenQ] = useState(0);

  const courses = useApiQuery(["admin", "courses-for-tests"], () => api.get(ENDPOINTS.course.root, { params: { limit: 500 } }).then((r) => r.data?.courses || r.data?.data || []), { staleTime: 10 * 60_000 });

  useEffect(() => {
    if (isNew) return;
    let off = false;
    assessmentService
      .adminGet(id)
      .then((a) => {
        if (off) return;
        setForm(fromServer(a));
        setLoaded(true);
      })
      .catch((err) => toast.error(getErrorMessage(err, "Could not load this test")));
    return () => {
      off = true;
    };
  }, [id, isNew]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setResult = (i, patch) => setForm((f) => ({ ...f, results: f.results.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setQuestion = (i, patch) => setForm((f) => ({ ...f, questions: f.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const setOption = (qi, oi, patch) =>
    setForm((f) => ({ ...f, questions: f.questions.map((q, j) => (j === qi ? { ...q, options: q.options.map((o, k) => (k === oi ? { ...o, ...patch } : o)) } : q)) }));
  const setPoints = (qi, oi, key, value) => {
    const n = value === "" ? 0 : Math.max(-10, Math.min(10, Number(value) || 0));
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, j) =>
        j === qi ? { ...q, options: q.options.map((o, k) => (k === oi ? { ...o, scores: { ...o.scores, [key]: n } } : o)) } : q
      ),
    }));
  };
  const moveQuestion = (i, dir) =>
    setForm((f) => {
      const qs = [...f.questions];
      const j = i + dir;
      if (j < 0 || j >= qs.length) return f;
      [qs[i], qs[j]] = [qs[j], qs[i]];
      setOpenQ(j);
      return { ...f, questions: qs };
    });

  const loadTemplate = (key) => {
    const tpl = TEMPLATES.find((t) => t.key === key);
    if (!tpl) return;
    if (form.title && !window.confirm("Replace what you have written with this sample?")) return;
    setForm(fromServer(structuredClone(tpl.data)));
    setOpenQ(0);
    toast.success("Sample loaded. Change anything, then save.");
  };

  const problems = useMemo(() => {
    const p = [];
    if (!form.title.trim()) p.push("Test title");
    if (form.results.length < 2) p.push("At least 2 result paths");
    form.results.forEach((r, i) => !r.name.trim() && p.push(`Name of result path ${i + 1}`));
    if (!form.questions.length) p.push("At least 1 question");
    form.questions.forEach((q, i) => {
      if (!q.text.trim()) p.push(`Question ${i + 1} text`);
      if (q.options.filter((o) => o.text.trim()).length < 2) p.push(`Question ${i + 1}: 2 options`);
    });
    return p;
  }, [form]);

  // paths no option gives points to can never win: warn the admin
  const unscored = form.results.filter((r) => !form.questions.some((q) => q.options.some((o) => Number(o.scores?.[r.key]) > 0)));

  const save = async () => {
    if (problems.length) return toast.error(`Please fill: ${problems.slice(0, 4).join(", ")}${problems.length > 4 ? "…" : ""}`);
    setSaving(true);
    const body = {
      ...form,
      durationMin: Number(form.durationMin) || 10,
      order: Number(form.order) || 0,
      results: form.results.map((r) => ({
        key: r.key,
        name: r.name,
        summary: r.summary,
        color: r.color,
        careers: r.careers.filter(Boolean),
        courses: r.courses,
        courseSlugs: r.courseSlugs,
      })),
      questions: form.questions.map((q) => ({
        ...(q._id && { _id: q._id }),
        text: q.text,
        hint: q.hint || "",
        section: q.section || "",
        multiple: !!q.multiple,
        options: q.options.filter((o) => o.text.trim()).map((o) => ({ ...(o._id && { _id: o._id }), text: o.text, scores: o.scores || {} })),
      })),
    };
    delete body._id;
    delete body.attemptCount;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.__v;
    try {
      const saved = isNew ? await assessmentService.create(body) : await assessmentService.update(id, body);
      toast.success("Test saved");
      if (isNew && saved?._id) router.replace(`/admin/career-tests/${saved._id}`);
      else if (saved) setForm(fromServer(saved));
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save the test"));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded)
    return (
      <div className="flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
        <Loader2 size={16} className="animate-spin" /> Loading the test…
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href="/admin/career-tests" aria-label="All tests" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">{isNew ? "New career test" : form.title || "Edit test"}</h1>
            <p className="text-xs text-slate-500">
              {form.questions.length} questions · {form.results.length} result paths
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600">
            <FileDown size={14} />
            <select className="bg-transparent outline-none" value="" onChange={(e) => loadTemplate(e.target.value)} aria-label="Load a sample test">
              <option value="">Load a sample…</option>
              {TEMPLATES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          {!isNew && form.slug && (
            <a href={`/why-careervidya/career-finder/${form.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <ExternalLink size={14} /> Open on site
            </a>
          )}
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {saving ? "Saving…" : "Save test"}
          </button>
        </div>
      </div>

      {/* 1. details */}
      <Card n={1} title="Test details" hint="This is what students see on the Career Finder card and at the start of the test.">
        <div className="grid gap-3 md:grid-cols-2">
          <Label text="Title *" className="md:col-span-2">
            <input className={field} value={form.title} placeholder="Career Analysis for 11th & 12th Class" onChange={(e) => set({ title: e.target.value })} />
          </Label>
          <Label text="Card text" className="md:col-span-2">
            <textarea className={`${field} min-h-[70px] resize-y`} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </Label>
          <Label text="Who it is for">
            <input className={field} value={form.audience} placeholder="11th & 12th students" onChange={(e) => set({ audience: e.target.value })} />
          </Label>
          <Label text="Page URL" hint={`/why-careervidya/career-finder/${form.slug || "made-from-the-title"}`}>
            <input className={field} value={form.slug} placeholder="Left empty, made from the title" onChange={(e) => set({ slug: e.target.value })} />
          </Label>
          <div className="grid grid-cols-3 gap-3 md:col-span-2">
            <Label text="Card colour">
              <select className={field} value={form.theme} onChange={(e) => set({ theme: e.target.value })}>
                <option value="blue">Blue</option>
                <option value="orange">Orange</option>
                <option value="white">White</option>
              </select>
            </Label>
            <Label text="Minutes">
              <input type="number" min={1} className={field} value={form.durationMin} onChange={(e) => set({ durationMin: e.target.value })} />
            </Label>
            <Label text="Order on page">
              <input type="number" min={0} className={field} value={form.order} onChange={(e) => set({ order: e.target.value })} />
            </Label>
          </div>
          <Label text="Text at the top of every report" className="md:col-span-2">
            <textarea className={`${field} min-h-[60px] resize-y`} value={form.resultIntro} placeholder="Based on your answers, this is the path that fits you best…" onChange={(e) => set({ resultIntro: e.target.value })} />
          </Label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} /> Show this test on the website
          </label>
        </div>
      </Card>

      {/* 2. result paths */}
      <Card n={2} title={`Result paths (${form.results.length})`} hint="The possible outcomes. The student gets the path their answers point to most.">
        {unscored.length > 0 && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            No answer gives points to: <strong>{unscored.map((r) => r.name || "unnamed path").join(", ")}</strong>. Give some options points for it in the questions below, or it can never be the result.
          </p>
        )}
        <div className="grid gap-3 lg:grid-cols-2">
          {form.results.map((r, i) => (
            <div key={r.key} className="space-y-2.5 rounded-xl border border-slate-200 p-3" style={{ borderLeft: `4px solid ${r.color}` }}>
              <div className="flex items-center gap-2">
                <input type="color" aria-label="Colour" value={r.color} onChange={(e) => setResult(i, { color: e.target.value })} className="h-8 w-9 cursor-pointer rounded border border-slate-200 p-0.5" />
                <input className={field} value={r.name} placeholder={`Path ${i + 1}, e.g. Engineering & Technology`} onChange={(e) => setResult(i, { name: e.target.value })} />
                <button
                  type="button"
                  aria-label="Remove path"
                  onClick={() => window.confirm(`Remove "${r.name || "this path"}"? Its points in the questions are removed too.`) && setForm((f) => ({ ...f, results: f.results.filter((_, j) => j !== i) }))}
                  className="rounded p-1.5 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <textarea className={`${field} min-h-[56px] resize-y`} value={r.summary} placeholder="Why this path suits the student (shown on the report)" onChange={(e) => setResult(i, { summary: e.target.value })} />
              <Label text="Careers (comma separated)">
                <input className={field} value={r.careers.join(", ")} placeholder="Software Engineer, Data Analyst" onChange={(e) => setResult(i, { careers: e.target.value.split(",").map((x) => x.trimStart()) })} />
              </Label>
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">Courses (link a course page to make it clickable)</span>
                <div className="space-y-1.5">
                  {r.courses.map((c, ci) => (
                    <div key={ci} className="flex gap-1.5">
                      <input className={field} value={c} placeholder="Course name" onChange={(e) => setResult(i, { courses: r.courses.map((x, k) => (k === ci ? e.target.value : x)) })} />
                      <select className={`${field} max-w-[45%]`} value={r.courseSlugs[ci] || ""} onChange={(e) => setResult(i, { courseSlugs: r.courses.map((_, k) => (k === ci ? e.target.value : r.courseSlugs[k] || "")) })}>
                        <option value="">No link</option>
                        {(courses.data || []).map((co) => (
                          <option key={co._id} value={co.slug}>
                            {co.name}
                          </option>
                        ))}
                        {r.courseSlugs[ci] && !(courses.data || []).some((co) => co.slug === r.courseSlugs[ci]) && <option value={r.courseSlugs[ci]}>{r.courseSlugs[ci]}</option>}
                      </select>
                      <button type="button" aria-label="Remove course" onClick={() => setResult(i, { courses: r.courses.filter((_, k) => k !== ci), courseSlugs: r.courseSlugs.filter((_, k) => k !== ci) })} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-500">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setResult(i, { courses: [...r.courses, ""], courseSlugs: [...r.courseSlugs, ""] })} className="text-xs font-semibold text-primary hover:underline">
                    + Add course
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setForm((f) => ({ ...f, results: [...f.results, blankResult(f.results.length)] }))} className="flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-xs font-semibold text-primary hover:bg-slate-50">
          <Plus size={14} /> Add result path
        </button>
      </Card>

      {/* 3. questions */}
      <Card n={3} title={`Questions (${form.questions.length})`} hint="For every answer, give points (0–10) to the paths it points to. Leave the rest empty.">
        <div className="space-y-2.5">
          {form.questions.map((q, qi) => {
            const open = openQ === qi;
            return (
              <div key={q._id || qi} className={`rounded-xl border ${open ? "border-[var(--cv-primary)]/40 shadow-sm" : "border-slate-200"}`}>
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button type="button" onClick={() => setOpenQ(open ? -1 : qi)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">{qi + 1}</span>
                    <span className={`truncate text-sm font-semibold ${q.text ? "text-slate-900" : "text-slate-400"}`}>{q.text || "New question"}</span>
                    {q.section && <span className="hidden shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 sm:inline">{q.section}</span>}
                  </button>
                  <div className="flex shrink-0 items-center">
                    <IconBtn label="Move up" onClick={() => moveQuestion(qi, -1)} disabled={qi === 0} icon={ArrowUp} />
                    <IconBtn label="Move down" onClick={() => moveQuestion(qi, 1)} disabled={qi === form.questions.length - 1} icon={ArrowDown} />
                    <IconBtn
                      label="Duplicate"
                      onClick={() => {
                        const copy = structuredClone(q);
                        delete copy._id;
                        copy.options.forEach((o) => delete o._id);
                        setForm((f) => ({ ...f, questions: [...f.questions.slice(0, qi + 1), copy, ...f.questions.slice(qi + 1)] }));
                        setOpenQ(qi + 1);
                      }}
                      icon={Copy}
                    />
                    <IconBtn label="Delete" tone="red" onClick={() => window.confirm("Delete this question?") && setForm((f) => ({ ...f, questions: f.questions.filter((_, j) => j !== qi) }))} icon={Trash2} />
                  </div>
                </div>

                {open && (
                  <div className="space-y-3 border-t border-slate-100 p-3">
                    <textarea className={`${field} min-h-[56px] resize-y font-medium`} value={q.text} placeholder="Question, e.g. Which subject do you enjoy the most?" onChange={(e) => setQuestion(qi, { text: e.target.value })} />
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input className={field} value={q.section} placeholder="Section (Interests, EQ…)" onChange={(e) => setQuestion(qi, { section: e.target.value })} />
                      <input className={`${field} sm:col-span-2`} value={q.hint} placeholder="Small help text (optional)" onChange={(e) => setQuestion(qi, { hint: e.target.value })} />
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input type="checkbox" checked={!!q.multiple} onChange={(e) => setQuestion(qi, { multiple: e.target.checked })} /> Students can pick more than one answer
                    </label>

                    {/* options × paths points grid */}
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="cv-table w-full min-w-[560px] text-sm">
                        <thead>
                          <tr className="bg-slate-50 text-left text-[11px] text-slate-500">
                            <th className="px-2 py-2 font-semibold">Answer option</th>
                            {form.results.map((r) => (
                              <th key={r.key} className="w-[72px] px-1 py-2 text-center font-semibold" title={r.name}>
                                <span className="line-clamp-2 leading-tight" style={{ color: r.color }}>
                                  {r.name || "Path"}
                                </span>
                              </th>
                            ))}
                            <th className="w-8" />
                          </tr>
                        </thead>
                        <tbody>
                          {q.options.map((o, oi) => (
                            <tr key={o._id || oi} className="border-t border-slate-100">
                              <td className="px-2 py-1.5">
                                <input className={`${field} py-1.5`} value={o.text} placeholder={`Option ${String.fromCharCode(65 + oi)}`} onChange={(e) => setOption(qi, oi, { text: e.target.value })} />
                              </td>
                              {form.results.map((r) => {
                                const v = o.scores?.[r.key];
                                return (
                                  <td key={r.key} className="px-1 py-1.5 text-center">
                                    <input
                                      type="number"
                                      min={0}
                                      max={10}
                                      inputMode="numeric"
                                      aria-label={`Points for ${r.name || "path"}`}
                                      value={v ? v : ""}
                                      placeholder="0"
                                      onChange={(e) => setPoints(qi, oi, r.key, e.target.value)}
                                      className={`w-14 rounded-md border px-1.5 py-1.5 text-center text-sm outline-none focus:border-[var(--cv-primary)] ${v > 0 ? "font-bold" : "border-slate-200 text-slate-400"}`}
                                      style={v > 0 ? { borderColor: r.color, color: r.color, background: `${r.color}12` } : undefined}
                                    />
                                  </td>
                                );
                              })}
                              <td className="px-1 text-center">
                                <button type="button" aria-label="Remove option" disabled={q.options.length <= 2} onClick={() => setQuestion(qi, { options: q.options.filter((_, k) => k !== oi) })} className="rounded p-1 text-slate-400 hover:text-red-500 disabled:opacity-30">
                                  <X size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button type="button" disabled={q.options.length >= 12} onClick={() => setQuestion(qi, { options: [...q.options, blankOption()] })} className="text-xs font-semibold text-primary hover:underline disabled:opacity-40">
                      + Add answer option
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            setForm((f) => ({ ...f, questions: [...f.questions, blankQuestion()] }));
            setOpenQ(form.questions.length);
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-xs font-semibold text-primary hover:bg-slate-50"
        >
          <Plus size={14} /> Add question
        </button>
      </Card>

      <div className="flex justify-end pb-6">
        <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {saving ? "Saving…" : "Save test"}
        </button>
      </div>
    </div>
  );
}

function Card({ n, title, hint, children }) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{n}</span> {title}
        </h2>
        {hint && <p className="mt-0.5 pl-7 text-xs text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Label({ text, hint, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{text}</span>
      {children}
      {hint && <span className="mt-1 block truncate text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function IconBtn({ icon: Icon, label, onClick, disabled, tone }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled} className={`rounded p-1.5 disabled:opacity-30 ${tone === "red" ? "text-red-500 hover:bg-red-50" : "text-slate-500 hover:bg-slate-100"}`}>
      <Icon size={14} />
    </button>
  );
}
