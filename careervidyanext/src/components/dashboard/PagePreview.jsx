"use client";
// "How will it look?" — shows the real public page with unsaved form data, at true
// desktop and phone widths (each in its own frame, so mobile layouts kick in), before
// anything goes live. Used by add/edit course and university.
import { useEffect, useRef, useState } from "react";
import { Loader2, Monitor, Rocket, Smartphone, X, Columns2 } from "lucide-react";

const DESKTOP_W = 1280;
const PHONE_W = 390;
const PHONE_H = 844;

/** One device frame. Sends the data once the page inside says it is ready. */
function Frame({ kind, data, graph, width, height, scale, title }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow) return;
      if (e.data?.type === "cv-preview-ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (ready && data) ref.current?.contentWindow?.postMessage({ type: "cv-preview-data", data, graph }, window.location.origin);
  }, [ready, data, graph]);

  return (
    <div style={{ width: width * scale, height: height * scale }} className="relative shrink-0">
      <iframe
        ref={ref}
        src={`/preview/${kind}`}
        title={title}
        style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0 }}
        className="absolute left-0 top-0 bg-white"
      />
      {!ready && <div className="absolute inset-0 flex items-center justify-center bg-white/80 text-sm text-slate-500"><Loader2 className="mr-2 animate-spin" size={16} /> Loading…</div>}
    </div>
  );
}

export default function PagePreview({ open, onClose, kind, data, graph = null, loading = false, error = "", onPublish, publishing = false, publishLabel = "Looks good — publish" }) {
  const [device, setDevice] = useState("both");
  const stage = useRef(null);
  const [box, setBox] = useState({ w: 1200, h: 700 });

  useEffect(() => {
    if (!open) return;
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    const esc = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      ro.disconnect();
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const pad = 24;
  const showDesk = device !== "mobile";
  const showPhone = device !== "desktop";
  const phoneScale = Math.min(1, (box.h - pad * 2 - 28) / PHONE_H);
  const phoneW = showPhone ? PHONE_W * phoneScale + 24 : 0;
  const deskScale = Math.min(1, (box.w - pad * 2 - (showPhone ? phoneW + 24 : 0)) / DESKTOP_W);
  const deskH = Math.max(400, (box.h - pad * 2 - 28) / deskScale);

  const tab = (key, Icon, label) => (
    <button type="button" onClick={() => setDevice(key)} aria-pressed={device === key} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${device === key ? "bg-white text-slate-900 shadow" : "text-slate-300 hover:text-white"}`}>
      <Icon size={14} /> {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-900" role="dialog" aria-modal="true" aria-label="Page preview">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-2.5 text-white">
        <p className="mr-auto text-sm font-bold">Preview — how visitors will see this {kind} <span className="ml-1 font-normal text-slate-400">(not live yet)</span></p>
        <div className="flex gap-1 rounded-xl bg-white/10 p-1">
          {tab("both", Columns2, "Both")}
          {tab("desktop", Monitor, "Desktop")}
          {tab("mobile", Smartphone, "Mobile")}
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"><X size={14} /> Back to editing</button>
        {onPublish && (
          <button type="button" onClick={onPublish} disabled={publishing || loading || !!error || !data} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
            {publishing ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />} {publishing ? "Publishing…" : publishLabel}
          </button>
        )}
      </div>

      <div ref={stage} className="flex min-h-0 flex-1 items-start justify-center gap-6 overflow-auto p-6">
        {loading ? (
          <p className="m-auto flex items-center text-sm text-slate-300"><Loader2 className="mr-2 animate-spin" size={16} /> Building preview…</p>
        ) : error ? (
          <p className="m-auto max-w-md rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-200">{error}</p>
        ) : (
          <>
            {showDesk && (
              <figure className="m-0">
                <figcaption className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"><Monitor size={12} /> Desktop · {DESKTOP_W}px</figcaption>
                <div className="overflow-hidden rounded-lg ring-1 ring-white/20">
                  <Frame kind={kind} data={data} graph={graph} width={DESKTOP_W} height={deskH} scale={deskScale} title="Desktop preview" />
                </div>
              </figure>
            )}
            {showPhone && (
              <figure className="m-0">
                <figcaption className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"><Smartphone size={12} /> Phone · {PHONE_W}px</figcaption>
                <div className="overflow-hidden rounded-[28px] border-[10px] border-slate-700 bg-slate-700 shadow-2xl">
                  <Frame kind={kind} data={data} graph={graph} width={PHONE_W} height={PHONE_H} scale={phoneScale} title="Phone preview" />
                </div>
              </figure>
            )}
          </>
        )}
      </div>
    </div>
  );
}
