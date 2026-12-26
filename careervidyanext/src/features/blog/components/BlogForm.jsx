"use client";
// Create or edit a blog: the same page for both (WordPress-style). The left side is
// the title and one editor for the whole post; the right side holds publish,
// cover, category, author and SEO. Editing loads the full post from the server,
// and older block-based posts open in the editor with every block in place.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, ImageIcon, Loader2, Plus, Save, Send, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import RichTextField from "@/app/admin/components/RichTextField.jsx";
import BlogEditor, { uploadInlineDataImages } from "./BlogEditor.jsx";
import { blocksToHtml, cleanEditorHtml, isEditorEmpty } from "../utils/blocksToHtml.js";

const DRAFT_KEY = "blogEditorDraft.v2";
const OLD_DRAFT_KEY = "blogFormDraft";
const HISTORY_KEY = "blogFormFieldHistory";

const emptyForm = () => ({
  custom_id: "",
  title: "",
  category: "",
  author: { name: "", designation: "", specialization: "", experience: "", description: "" },
  body: "",
  faqs: [],
  seo: { meta_title: "", meta_desc: "", keywords: "" },
});

const slugify = (s = "") =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 90);

const fromBlog = (blog = {}) => ({
  custom_id: blog.custom_id || "",
  title: blog.title || "",
  category: blog.category || "",
  // keep everything (incl. profile_img), so saving never drops the author photo
  author: { name: "", designation: "", specialization: "", experience: "", description: "", ...(blog.author || {}) },
  body: blocksToHtml(blog.content),
  faqs: (blog.faqs || []).map((f) => ({ question: f.question || "", answer: f.answer || "" })),
  seo: {
    meta_title: blog.seo?.meta_title || "",
    meta_desc: blog.seo?.meta_desc || "",
    keywords: Array.isArray(blog.seo?.keywords) ? blog.seo.keywords.join(", ") : blog.seo?.keywords || "",
  },
});

const readDraft = () => {
  try {
    const v2 = localStorage.getItem(DRAFT_KEY);
    if (v2) return JSON.parse(v2);
    const old = localStorage.getItem(OLD_DRAFT_KEY);
    if (old) {
      const d = JSON.parse(old);
      return { ...emptyForm(), ...d, body: d.body || blocksToHtml(d.content), faqs: (d.faqs || []).filter((f) => f.question || f.answer), seo: { ...emptyForm().seo, ...(d.seo || {}) } };
    }
  } catch {
    /* ignore a broken draft */
  }
  return null;
};

const field =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary)]/15";

export default function BlogForm({ editId }) {
  const router = useRouter();
  const isEdit = Boolean(editId);
  const [form, setForm] = useState(emptyForm);
  const [loaded, setLoaded] = useState(!isEdit);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [restored, setRestored] = useState(false);
  const [cover, setCover] = useState({ file: null, url: "" });
  const [authorPhoto, setAuthorPhoto] = useState({ file: null, url: "" });
  const [slug, setSlug] = useState("");
  const [history, setHistory] = useState({});
  const ready = useRef(false);

  /* ── load: the full blog when editing, else the saved draft ── */
  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}"));
    } catch {
      /* ignore */
    }
    if (!isEdit) {
      const d = readDraft();
      if (d) {
        setForm({ ...emptyForm(), ...d, author: { ...emptyForm().author, ...(d.author || {}) }, seo: { ...emptyForm().seo, ...(d.seo || {}) } });
        setRestored(true);
      }
      ready.current = true;
      return;
    }
    let off = false;
    setLoaded(false);
    api
      .get(ENDPOINTS.blog.byId(editId))
      .then((r) => {
        if (off) return;
        const blog = r?.data?.data;
        if (!blog) throw new Error("Blog not found");
        setForm(fromBlog(blog));
        setCover({ file: null, url: blog.image?.url || "" });
        setAuthorPhoto({ file: null, url: blog.author?.profile_img?.url || "" });
        setSlug(blog.slug || "");
        setLoaded(true);
        ready.current = true;
      })
      .catch((err) => !off && setLoadError(getErrorMessage(err, "Could not load this blog.")));
    return () => {
      off = true;
    };
  }, [editId, isEdit]);

  /* ── autosave draft (new posts only) ── */
  useEffect(() => {
    if (isEdit || !ready.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      } catch {
        /* storage full: skip */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [form, isEdit]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setAuthor = (patch) => setForm((f) => ({ ...f, author: { ...f.author, ...patch } }));
  const setSeo = (patch) => setForm((f) => ({ ...f, seo: { ...f.seo, ...patch } }));

  const remember = (key, value) => {
    const v = String(value || "").trim();
    if (!v) return;
    setHistory((h) => {
      const next = { ...h, [key]: [v, ...(h[key] || []).filter((x) => x !== v)].slice(0, 8) };
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const pickFile = (setter) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setter({ file, url: URL.createObjectURL(file) });
  };

  const clearDraft = () => {
    if (!window.confirm("Clear this draft and start a new blog?")) return;
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(OLD_DRAFT_KEY);
    setForm(emptyForm());
    setCover({ file: null, url: "" });
    setAuthorPhoto({ file: null, url: "" });
    setRestored(false);
  };

  const problems = useMemo(() => {
    const p = [];
    if (!form.title.trim()) p.push("Title");
    if (!form.category.trim()) p.push("Category");
    if (!form.author.name?.trim()) p.push("Author name");
    if (isEditorEmpty(form.body)) p.push("Blog content");
    return p;
  }, [form]);

  const save = async () => {
    if (problems.length) return toast.error(`Please fill: ${problems.join(", ")}`);
    setSaving(true);
    try {
      const body = await uploadInlineDataImages(cleanEditorHtml(form.body));
      const payload = {
        custom_id: form.custom_id.trim() || slugify(form.title),
        title: form.title.trim(),
        category: form.category.trim(),
        author: form.author,
        content: [{ type: "html", text: body }],
        faqs: form.faqs.filter((f) => f.question.trim() || String(f.answer || "").replace(/<[^>]*>/g, "").trim()),
        seo: {
          meta_title: form.seo.meta_title.trim(),
          meta_desc: form.seo.meta_desc.trim(),
          keywords: form.seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
        },
      };
      const data = new FormData();
      data.append("jsonData", JSON.stringify(payload));
      if (cover.file) data.append("coverImage", cover.file);
      if (authorPhoto.file) data.append("authorImage", authorPhoto.file);
      const opts = { headers: { "Content-Type": "multipart/form-data" } };
      const res = isEdit ? await api.put(ENDPOINTS.blog.byId(editId), data, opts) : await api.post(ENDPOINTS.blog.root, data, opts);
      const saved = res?.data?.data;
      if (isEdit) {
        toast.success("Blog updated");
        if (saved) {
          setSlug(saved.slug || slug);
          setCover({ file: null, url: saved.image?.url || cover.url });
          setAuthorPhoto({ file: null, url: saved.author?.profile_img?.url || authorPhoto.url });
          setForm(fromBlog(saved));
        }
      } else {
        toast.success("Blog published");
        localStorage.removeItem(DRAFT_KEY);
        localStorage.removeItem(OLD_DRAFT_KEY);
        if (saved?._id) router.replace(`/admin/add-blog?edit=${saved._id}`);
        else setForm(emptyForm());
      }
    } catch (err) {
      toast.error(getErrorMessage(err, isEdit ? "Update failed" : "Publishing failed"));
    } finally {
      setSaving(false);
    }
  };

  if (loadError)
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <p className="text-sm font-medium text-red-600">{loadError}</p>
        <Link href="/admin/blogs" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft size={14} /> Back to blogs
        </Link>
      </div>
    );

  if (!loaded)
    return (
      <div className="flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
        <Loader2 size={16} className="animate-spin" /> Loading the blog…
      </div>
    );

  const list = (key) => (
    <datalist id={`dl-${key}`}>
      {(history[key] || []).map((v) => (
        <option key={v} value={v} />
      ))}
    </datalist>
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href="/admin/blogs" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50" aria-label="All blogs">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">{isEdit ? "Edit blog" : "New blog"}</h1>
            <p className="text-xs text-slate-500">{isEdit ? "Every part of the post is here. Change anything and update." : "Write the whole post in one place. Your draft saves on its own."}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isEdit && slug && (
            <a href={`/blog/${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <ExternalLink size={14} /> View live
            </a>
          )}
          {!isEdit && (
            <button type="button" onClick={clearDraft} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">
              Clear draft
            </button>
          )}
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60">
            {saving ? <Loader2 size={14} className="animate-spin" /> : isEdit ? <Save size={14} /> : <Send size={14} />}
            {saving ? "Saving…" : isEdit ? "Update blog" : "Publish blog"}
          </button>
        </div>
      </div>

      {restored && (
        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Your earlier draft was restored. Images you picked for the cover or author need picking again.
          <button type="button" onClick={() => setRestored(false)} className="font-semibold">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* ── main: title + editor + FAQs ── */}
        <div className="min-w-0 space-y-4">
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xl font-bold text-slate-900 outline-none placeholder:text-slate-300 focus:border-[var(--cv-primary)] sm:text-2xl"
            placeholder="Blog title"
            value={form.title}
            list="dl-title"
            onChange={(e) => set({ title: e.target.value })}
            onBlur={(e) => remember("title", e.target.value)}
          />
          {list("title")}

          <BlogEditor value={form.body} onChange={(body) => set({ body })} />

          <Card title={`FAQs (${form.faqs.length})`}>
            <div className="space-y-3">
              {form.faqs.map((f, i) => (
                <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-violet-600">Q{i + 1}</span>
                    <input
                      className={field}
                      placeholder="Question"
                      value={f.question}
                      onChange={(e) => set({ faqs: form.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)) })}
                    />
                    <button type="button" aria-label="Remove FAQ" onClick={() => set({ faqs: form.faqs.filter((_, j) => j !== i) })} className="rounded p-1.5 text-red-500 hover:bg-red-50">
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <RichTextField value={f.answer} onChange={(v) => setForm((cur) => ({ ...cur, faqs: cur.faqs.map((x, j) => (j === i ? { ...x, answer: v } : x)) }))} placeholder="Answer…" minHeight="70px" />
                </div>
              ))}
              <button
                type="button"
                onClick={() => set({ faqs: [...form.faqs, { question: "", answer: "" }] })}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-violet-200 py-2.5 text-xs font-semibold text-violet-600 hover:bg-violet-50"
              >
                <Plus size={14} /> Add FAQ
              </button>
            </div>
          </Card>
        </div>

        {/* ── sidebar ── */}
        <aside className="min-w-0 space-y-4">
          <Card title="Post">
            <Label text="Category *">
              <input className={field} list="dl-category" value={form.category} placeholder="e.g. Online MBA" onChange={(e) => set({ category: e.target.value })} onBlur={(e) => remember("category", e.target.value)} />
              {list("category")}
            </Label>
            <Label text="Custom ID" hint="Left empty, it is made from the title.">
              <input className={field} value={form.custom_id} placeholder={slugify(form.title) || "url-friendly-id"} onChange={(e) => set({ custom_id: e.target.value })} />
            </Label>
            {isEdit && slug && <p className="break-all text-[11px] text-slate-500">Live URL: /blog/{slug}</p>}
          </Card>

          <Card title="Cover image">
            <ImagePick url={cover.url} onPick={pickFile(setCover)} label={cover.url ? "Change cover" : "Choose cover"} wide />
          </Card>

          <Card title="Author">
            <div className="flex items-center gap-3">
              <ImagePick url={authorPhoto.url} onPick={pickFile(setAuthorPhoto)} label="Photo" round />
              <div className="min-w-0 flex-1">
                <Label text="Name *">
                  <input className={field} list="dl-author_name" value={form.author.name || ""} onChange={(e) => setAuthor({ name: e.target.value })} onBlur={(e) => remember("author_name", e.target.value)} />
                  {list("author_name")}
                </Label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Label text="Designation">
                <input className={field} list="dl-author_designation" value={form.author.designation || ""} onChange={(e) => setAuthor({ designation: e.target.value })} onBlur={(e) => remember("author_designation", e.target.value)} />
                {list("author_designation")}
              </Label>
              <Label text="Experience">
                <input className={field} list="dl-author_experience" value={form.author.experience || ""} onChange={(e) => setAuthor({ experience: e.target.value })} onBlur={(e) => remember("author_experience", e.target.value)} />
                {list("author_experience")}
              </Label>
            </div>
            <Label text="Specialization">
              <input className={field} list="dl-author_specialization" value={form.author.specialization || ""} onChange={(e) => setAuthor({ specialization: e.target.value })} onBlur={(e) => remember("author_specialization", e.target.value)} />
              {list("author_specialization")}
            </Label>
            <Label text="Short bio">
              <RichTextField value={form.author.description || ""} onChange={(v) => setForm((cur) => ({ ...cur, author: { ...cur.author, description: v } }))} placeholder="Short author bio…" minHeight="70px" />
            </Label>
          </Card>

          <Card title="SEO">
            <Label text={`Meta title (${form.seo.meta_title.length}/60)`}>
              <input className={field} value={form.seo.meta_title} placeholder={form.title || "Shown in Google results"} onChange={(e) => setSeo({ meta_title: e.target.value })} />
            </Label>
            <Label text={`Meta description (${form.seo.meta_desc.length}/160)`}>
              <textarea className={`${field} min-h-[80px] resize-y`} value={form.seo.meta_desc} onChange={(e) => setSeo({ meta_desc: e.target.value })} />
            </Label>
            <Label text="Keywords (comma separated)">
              <input className={field} list="dl-keywords" value={form.seo.keywords} placeholder="online mba, distance mba" onChange={(e) => setSeo({ keywords: e.target.value })} onBlur={(e) => remember("keywords", e.target.value)} />
              {list("keywords")}
            </Label>
          </Card>

          <button type="button" onClick={save} disabled={saving} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {saving ? <Loader2 size={15} className="animate-spin" /> : isEdit ? <Save size={15} /> : <Send size={15} />}
            {saving ? "Saving…" : isEdit ? "Update blog" : "Publish blog"}
          </button>
        </aside>
      </div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function Label({ text, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{text}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function ImagePick({ url, onPick, label, wide, round }) {
  return (
    <label className={`group relative block shrink-0 cursor-pointer overflow-hidden border border-dashed border-slate-300 bg-slate-50 hover:border-[var(--cv-primary)] ${wide ? "aspect-video w-full rounded-lg" : ""} ${round ? "h-16 w-16 rounded-full" : ""}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-400">
          <ImageIcon size={wide ? 22 : 16} />
          {wide && label}
        </span>
      )}
      {url && wide && <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">{label}</span>}
      <input type="file" accept="image/*" className="sr-only" onChange={onPick} />
    </label>
  );
}
