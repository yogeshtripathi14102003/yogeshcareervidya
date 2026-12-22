"use client";
// UI for the counsellor ticket screen: raise form, ticket card, broadcast + reply banners.
import { useState } from "react";
import { Bell, Clock, History, MessageSquare, Radio, Send, Tag, X } from "lucide-react";
import { Form, SelectField, SubmitButton, TextField, TextareaField, z } from "@/components/forms";
import { useT } from "@/context/PreferencesContext.jsx";

const fmt = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

export const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Enter a short subject").max(150),
  urgency: z.enum(["Low", "Medium", "High", "Urgent"]),
  issue: z.string().trim().min(5, "Describe the issue").max(2000),
  goals: z.string().trim().max(500).optional(),
});
const EMPTY = { subject: "", urgency: "Medium", issue: "", goals: "" };
const URGENCY = ["Low", "Medium", "High", "Urgent"].map((v) => ({ value: v, label: v }));

export function TicketForm({ onSubmit }) {
  const t = useT();
  return (
    <section className="cv-card overflow-hidden lg:sticky lg:top-20">
      <p className="flex items-center gap-2 bg-[image:var(--cv-grad-navy)] p-4 font-bold !text-white">
        <MessageSquare size={18} /> {t("Raise a ticket")}
      </p>
      <Form schema={ticketSchema} defaultValues={EMPTY} onSubmit={onSubmit} resetOnSuccess className="space-y-3 p-5">
        <TextField name="subject" label={t("Subject")} required placeholder={t("Short title…")} />
        <SelectField name="urgency" label={t("Urgency")} options={URGENCY.map((o) => ({ ...o, label: t(o.label) }))} placeholder={null} />
        <TextareaField name="issue" label={t("Explain your issue")} required rows={4} />
        <TextField name="goals" label={t("Goals (optional)")} placeholder={t("What is the expected outcome?")} />
        <SubmitButton>
          <Send size={15} /> {t("Submit ticket")}
        </SubmitButton>
      </Form>
    </section>
  );
}

export function TicketCard({ ticket }) {
  const t = useT();
  const resolved = ticket.status === "Resolved";
  const urgency = ticket.description?.urgency || "Medium";
  return (
    <article className={`cv-card relative overflow-hidden border-l-4 p-5 ${resolved ? "border-l-emerald-500" : "border-l-amber-400"}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase text-primary">
            <Tag size={12} /> ID: {ticket._id?.slice(-6)}
          </p>
          <h3 className="font-bold text-slate-800">{ticket.subject}</h3>
        </div>
        <div className="text-right">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${resolved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{t(ticket.status || "Open")}</span>
          <p className={`mt-1 text-[10px] ${urgency === "Urgent" ? "font-bold text-danger" : "text-slate-400"}`}>{t("Priority")}: {t(urgency)}</p>
        </div>
      </div>
      <p className="mb-3 break-words rounded-md border-l-2 border-slate-200 bg-slate-50 p-3 text-sm italic text-slate-600">{ticket.description?.issue || t("No description provided")}</p>
      {ticket.description?.goals && (
        <p className="mb-3 text-xs text-slate-500">
          <strong className="text-slate-700">{t("Goals")}:</strong> {ticket.description.goals}
        </p>
      )}
      {ticket.adminMessages?.length > 0 && (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-primary">
            <History size={12} /> {t("Admin replies")} ({ticket.adminMessages.length})
          </p>
          <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
            {ticket.adminMessages.map((m, i) => (
              <div key={m._id || i} className="flex gap-3 rounded-lg border border-blue-100 bg-primary-light p-3">
                <MessageSquare size={14} className="mt-0.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="break-words text-xs font-medium text-slate-800">{m.message}</p>
                  <p className="mt-1 text-[10px] uppercase text-slate-400">{fmt(m.sentAt || ticket.updatedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 flex items-center gap-1 text-[10px] text-slate-300">
        <Clock size={10} /> {t("Created")}: {new Date(ticket.createdAt).toLocaleDateString("en-IN")}
      </p>
    </article>
  );
}

export function BroadcastBanner({ messages, msgKey, onDismiss }) {
  const t = useT();
  const [open, setOpen] = useState(null);
  if (!messages.length) return null;
  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-amber-800">
          <Radio size={16} className="animate-pulse" /> {t("Admin broadcast")}
        </p>
        <button onClick={() => onDismiss(messages.map(msgKey))} className="text-amber-500 hover:text-amber-800" aria-label={t("Dismiss all")}>
          <X size={15} />
        </button>
      </div>
      <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {messages.map((m, i) => (
          <li key={msgKey(m)}>
            <button onClick={() => setOpen(m)} className="flex w-full items-center gap-3 rounded-lg border border-amber-100 bg-white px-3 py-2 text-left shadow-sm hover:border-amber-300">
              {i === 0 && <span className="shrink-0 rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">{t("New")}</span>}
              <span className="flex-1 truncate text-xs font-medium text-slate-700">{m.message}</span>
              <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">{fmt(m.sentAt || m.timestamp)}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b bg-amber-50 px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-bold text-amber-800">
                <Radio size={16} /> {t("Broadcast message")}
              </p>
              <button onClick={() => setOpen(null)} className="rounded-full border bg-white p-1.5 text-slate-400 hover:text-slate-700" aria-label={t("Close")}>
                <X size={16} />
              </button>
            </div>
            <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words p-6 text-sm leading-relaxed text-slate-800">{open.message}</p>
            <p className="border-t px-6 py-3 text-right text-[11px] font-bold text-amber-700">{fmt(open.sentAt || open.timestamp)}</p>
          </div>
        </div>
      )}
    </section>
  );
}

export function ReplyBanner({ replies, onDismiss }) {
  const t = useT();
  if (!replies.length) return null;
  return (
    <section className="rounded-xl border border-blue-200 bg-primary-light p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-primary">
          <Bell size={16} /> {t("Admin replied on your tickets")}
        </p>
        <button onClick={() => onDismiss(replies.map((r) => r.id))} className="text-blue-300 hover:text-primary" aria-label={t("Dismiss all")}>
          <X size={15} />
        </button>
      </div>
      <ul className="max-h-40 space-y-2 overflow-y-auto pr-1">
        {replies.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-3 rounded border border-blue-100 bg-white p-2.5">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase text-blue-400">{t("Ticket")}: {r.subject}</p>
              <p className="mt-0.5 text-xs text-slate-700">{r.last?.message}</p>
            </div>
            <button onClick={() => onDismiss(r.id)} className="shrink-0 text-[10px] text-blue-300 hover:text-primary">{t("Dismiss")}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
