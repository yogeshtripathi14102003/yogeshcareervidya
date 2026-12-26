"use client";
// One continuous editor for a whole post (the way WordPress / Medium work): write,
// and put a heading, image, table, video, quote or link anywhere, including
// between two paragraphs you wrote earlier. No separate "blocks" to add.
// Images upload from the toolbar, paste or drag-drop and land at the cursor.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Eye, ExternalLink, FileText, ImagePlus, Link as LinkIcon, Loader2, PenLine, Trash2, X } from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { cleanEditorHtml, countWords } from "../utils/blocksToHtml.js";
import "react-quill-new/dist/quill.snow.css";
import "./blog-content.css";

// next/dynamic does not pass refs on, so the ref travels as a normal prop.
const ReactQuill = dynamic(
  async () => {
    const { default: RQ } = await import("react-quill-new");
    function QuillWithRef({ forwardedRef, ...props }) {
      return <RQ ref={forwardedRef} {...props} />;
    }
    return QuillWithRef;
  },
  { ssr: false, loading: () => <div className="h-[420px] animate-pulse bg-slate-50" /> }
);

const FORMATS = [
  "header", "bold", "italic", "underline", "strike", "color", "background",
  "align", "list", "indent", "blockquote", "code-block", "link", "image", "video",
  "table", "table-row", "table-body", "table-container",
];

const TOOLBAR = [
  [{ header: [2, 3, 4, false] }],
  ["bold", "italic", "underline", "strike"],
  [{ color: [] }, { background: [] }],
  [{ align: [] }],
  [{ list: "ordered" }, { list: "bullet" }, { indent: "-1" }, { indent: "+1" }],
  ["blockquote", "code-block"],
  ["link", "image", "video", "table"],
  ["clean"],
];

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
const MAX_IMAGE_MB = 10;

/** Uploads one image (File/Blob) and returns its public URL. */
export async function uploadEditorImage(file) {
  const fd = new FormData();
  fd.append("image", file, file.name || "image.png");
  const res = await api.post(ENDPOINTS.blog.uploadImage, fd, { headers: { "Content-Type": "multipart/form-data" } });
  const url = res?.data?.data?.url;
  if (!url) throw new Error("Upload failed");
  return url;
}

/** Pasted content can carry images as huge data: URLs; upload those and use real links. */
export async function uploadInlineDataImages(html = "", upload = uploadEditorImage) {
  const found = [...new Set(String(html).match(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g) || [])];
  let out = String(html);
  for (const dataUrl of found) {
    const blob = await (await fetch(dataUrl)).blob();
    const ext = (blob.type.split("/")[1] || "png").replace("+xml", "");
    const url = await upload(new File([blob], `pasted.${ext}`, { type: blob.type }));
    out = out.split(dataUrl).join(url);
  }
  return out;
}

const altFromName = (name = "") =>
  name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();

export default function BlogEditor({ value, onChange, placeholder = "Start writing your blog…", minHeight = 460, upload = uploadEditorImage }) {
  const quillRef = useRef(null);
  const [mode, setMode] = useState("write");
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const [inTable, setInTable] = useState(false);
  const [link, setLink] = useState(null); // { range, text, href }
  const uploadRef = useRef(upload);
  uploadRef.current = upload;

  const editor = () => quillRef.current?.getEditor?.();

  // Write in the same typography as the live post: tag the editing area once the
  // lazily loaded editor is ready.
  useEffect(() => {
    let raf;
    let tries = 0;
    const tag = () => {
      const root = quillRef.current?.getEditor?.()?.root;
      if (root) root.classList.add("cv-blog-content");
      else if (tries++ < 600) raf = requestAnimationFrame(tag);
    };
    tag();
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ── images: toolbar button, paste and drag-drop all come here ── */
  const insertImages = useCallback(async (files, atIndex) => {
    const q = editor();
    if (!q) return;
    let index = atIndex ?? q.getSelection(true)?.index ?? q.getLength();
    setError("");
    for (const file of files) {
      if (!IMAGE_TYPES.includes(file.type)) {
        setError("Only JPG, PNG, WEBP, GIF or AVIF images can be added.");
        continue;
      }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        setError(`"${file.name}" is bigger than ${MAX_IMAGE_MB} MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const url = await uploadRef.current(file);
        const alt = altFromName(file.name).replace(/"/g, "");
        q.clipboard.dangerouslyPasteHTML(index, `<img src="${url}" alt="${alt}">`, "user");
        index += 1;
        q.setSelection(index, 0, "silent");
      } catch (err) {
        setError(getErrorMessage(err, "Image upload failed. Please try again."));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }, []);

  const pickImage = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = IMAGE_TYPES.join(",");
    input.multiple = true;
    input.onchange = () => input.files?.length && insertImages(Array.from(input.files));
    input.click();
  }, [insertImages]);

  /* ── links: internal blog or any URL ── */
  const openLink = useCallback(() => {
    const q = editor();
    if (!q) return;
    let range = q.getSelection(true);
    const href = q.getFormat(range).link || "";
    if (range.length === 0 && href) {
      // cursor inside an existing link: take the whole link
      let start = range.index;
      let end = range.index;
      while (start > 0 && q.getFormat(start - 1, 1).link === href) start--;
      while (end < q.getLength() && q.getFormat(end, 1).link === href) end++;
      range = { index: start, length: end - start };
    }
    setLink({ range, text: q.getText(range.index, range.length), href });
  }, []);

  const insertTable = useCallback(() => {
    const q = editor();
    const table = q?.getModule("table");
    if (!table) return;
    const range = q.getSelection(true);
    // start the table on its own empty line, so the text (or image) where the
    // cursor sits is not pulled into the first cell
    const [line] = q.getLine(range.index);
    if (line && line.length() > 1) {
      const end = q.getIndex(line) + line.length() - 1;
      q.insertText(end, "\n", "user");
      q.setSelection(end + 1, 0, "silent");
    }
    table.insertTable(3, 3);
    setInTable(true);
  }, []);

  const modules = useMemo(
    () => ({
      table: true,
      toolbar: { container: TOOLBAR, handlers: { image: pickImage, link: openLink, table: insertTable } },
      uploader: {
        mimetypes: IMAGE_TYPES,
        handler(range, files) {
          insertImages(files, range?.index);
        },
      },
      clipboard: { matchVisual: false },
    }),
    [pickImage, openLink, insertTable, insertImages]
  );

  const tableAction = (fn) => {
    const t = editor()?.getModule("table");
    if (t?.[fn]) t[fn]();
    setInTable(Boolean(editor()?.getFormat()?.table));
  };

  const onSelection = (range) => {
    if (!range) return;
    setInTable(Boolean(editor()?.getFormat(range)?.table));
  };

  const words = countWords(value);
  const readMin = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="cv-blog-editor overflow-visible rounded-xl border border-slate-200 bg-white">
      {/* write / preview switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          {[
            { k: "write", label: "Write", icon: PenLine },
            { k: "preview", label: "Preview", icon: Eye },
          ].map(({ k, label, icon: Icon }) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${mode === k ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          {uploading > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
              <Loader2 size={12} className="animate-spin" /> Uploading image…
            </span>
          )}
          <span>{words} words · {readMin} min read</span>
        </div>
      </div>

      {mode === "write" && (
        <>
          <p className="flex items-center gap-1.5 border-b border-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
            <ImagePlus size={12} className="shrink-0 text-slate-400" />
            Click anywhere and use the toolbar. Paste or drag an image straight into the text to add it there.
          </p>
          {inTable && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-100 bg-amber-50 px-3 py-1.5 text-[11px]">
              <span className="font-semibold text-amber-800">Table:</span>
              {[
                ["insertRowBelow", "+ Row"],
                ["insertColumnRight", "+ Column"],
                ["deleteRow", "− Row"],
                ["deleteColumn", "− Column"],
                ["deleteTable", "Delete table"],
              ].map(([fn, label]) => (
                <button
                  key={fn}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => tableAction(fn)}
                  className={`rounded border px-2 py-0.5 font-semibold ${fn === "deleteTable" ? "border-red-200 bg-white text-red-600 hover:bg-red-50" : "border-amber-200 bg-white text-amber-800 hover:bg-amber-100"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <div className={mode === "write" ? "block" : "hidden"} style={{ "--cv-editor-min": `${minHeight}px` }}>
        <ReactQuill
          forwardedRef={quillRef}
          theme="snow"
          value={value || ""}
          onChange={(html) => onChange?.(html)}
          onChangeSelection={onSelection}
          placeholder={placeholder}
          modules={modules}
          formats={FORMATS}
        />
      </div>

      {mode === "preview" && (
        <div className="px-5 py-6 sm:px-8" style={{ minHeight }}>
          {value && countWords(value) + (/<(img|iframe|table)/i.test(value) ? 1 : 0) > 0 ? (
            <div className="cv-blog-content" dangerouslySetInnerHTML={{ __html: cleanEditorHtml(value) }} />
          ) : (
            <p className="text-sm text-slate-400">Nothing to preview yet.</p>
          )}
        </div>
      )}

      {error && (
        <p className="flex items-center justify-between gap-2 border-t border-red-100 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {error}
          <button type="button" onClick={() => setError("")} aria-label="Dismiss" className="text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </p>
      )}

      {link && <LinkDialog link={link} onClose={() => setLink(null)} getEditor={editor} />}

      <style jsx global>{`
        .cv-blog-editor .ql-toolbar.ql-snow {
          position: sticky;
          top: 0;
          z-index: 20;
          display: flex;
          flex-wrap: wrap;
          gap: 2px 0;
          border: 0;
          border-bottom: 1px solid #e2e8f0;
          background: #fff;
          padding: 6px 8px;
        }
        /* inside the admin dashboard, stay below its sticky top bar */
        .cv-dash .cv-blog-editor .ql-toolbar.ql-snow {
          top: 3.75rem;
        }
        .cv-blog-editor .ql-container.ql-snow {
          border: 0;
          font-family: inherit;
        }
        .cv-blog-editor .ql-editor {
          min-height: var(--cv-editor-min, 460px);
        }
        .cv-blog-editor .ql-snow .ql-tooltip {
          z-index: 30;
        }
        .cv-blog-editor .ql-snow .ql-tooltip[data-mode="video"]::before {
          content: "YouTube / video link:";
        }
        .cv-blog-editor .ql-picker {
          overflow: visible;
        }
      `}</style>
    </div>
  );
}

/* ───────────── link dialog ───────────── */

function LinkDialog({ link, onClose, getEditor }) {
  const [blogs, setBlogs] = useState([]);
  const [mode, setMode] = useState(link.href && !link.href.startsWith("/blog/") ? "url" : link.href ? "blog" : "url");
  const [url, setUrl] = useState(link.href && !link.href.startsWith("/blog/") ? link.href : "");
  const [slug, setSlug] = useState(link.href?.startsWith("/blog/") ? link.href.slice(6) : "");
  const [text, setText] = useState(link.text || "");
  const [err, setErr] = useState("");

  useEffect(() => {
    let off = false;
    api.get(ENDPOINTS.blog.root).then((r) => !off && setBlogs(Array.isArray(r?.data?.data) ? r.data.data : [])).catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  const apply = () => {
    const q = getEditor();
    if (!q) return onClose();
    const href = mode === "blog" ? (slug ? `/blog/${slug}` : "") : url.trim();
    if (!href) return setErr(mode === "blog" ? "Choose a blog." : "Enter a link.");
    if (mode === "url" && !/^(https?:\/\/|mailto:|tel:|\/)/i.test(href)) return setErr("Start the link with https://, / , mailto: or tel:");
    const label = text.trim() || href;
    const { index, length } = link.range;
    if (length > 0 && label === link.text) {
      q.formatText(index, length, "link", href, "user");
    } else {
      if (length > 0) q.deleteText(index, length, "user");
      q.insertText(index, label, { link: href }, "user");
      q.setSelection(index + label.length, 0, "silent");
    }
    onClose();
  };

  const remove = () => {
    const q = getEditor();
    if (q && link.range.length) q.formatText(link.range.index, link.range.length, "link", false, "user");
    onClose();
  };

  const tab = (k, label, Icon) => (
    <button
      type="button"
      onClick={() => setMode(k)}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium transition ${mode === k ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
    >
      <Icon size={15} /> {label}
    </button>
  );

  const field = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Add link" className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <LinkIcon size={18} className="text-blue-600" /> {link.href ? "Edit link" : "Add link"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">Text to show</span>
            <input className={field} value={text} onChange={(e) => setText(e.target.value)} placeholder="Link text" />
          </label>
          <div className="flex rounded-lg border border-slate-200 p-1">
            {tab("url", "Any URL", ExternalLink)}
            {tab("blog", "Another blog", FileText)}
          </div>
          {mode === "url" ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">URL</span>
              <input autoFocus className={field} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /course/online-mba" />
            </label>
          ) : (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Blog</span>
              <select className={field} value={slug} onChange={(e) => setSlug(e.target.value)}>
                <option value="">{blogs.length ? "Choose a blog" : "Loading blogs…"}</option>
                {blogs.map((b) => (
                  <option key={b._id} value={b.slug}>
                    {b.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {err && <p className="text-xs font-medium text-red-600">{err}</p>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-5 py-4">
          {link.href ? (
            <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
              <Trash2 size={15} /> Remove link
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button type="button" onClick={apply} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              Save link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
