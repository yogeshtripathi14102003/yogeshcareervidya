"use client";
// Counsellor lead table: call/WhatsApp, status, remark, next follow-up, and
// the student-profile + activity-timeline pop-ups for each row.
import { useEffect, useState } from "react";
import { BookOpen, Clock, GraduationCap, MapPin, Phone, Save, Smartphone, TicketPercent, User, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { toast } from "sonner";
import { useT } from "@/context/PreferencesContext.jsx";
import AdmissionForm from "./AdmissionForm.jsx";
import LeadTimelineModal from "./LeadTimelineModal.jsx";
import QuestionnaireCard from "@/features/suggest/QuestionnaireCard.jsx";
import { LEAD_STATUSES, toLocalInput } from "../constants.js";
import { DEAD_LEAD_MIN_DAYS, canMarkDead, isTodayIST, latestRemark, leadPhone, remarkCount, remarkUpdatedToday, statusLabel } from "../lib/leadUtils.js";

const control = "w-full rounded-md border border-slate-300 bg-white p-1.5 text-[11px] outline-none focus:border-primary";

function sourceTone(source) {
  if (source.startsWith("Website")) return "bg-sky-100 text-sky-700";
  if (source === "Suggest Me a University") return "bg-violet-100 text-violet-700";
  if (source === "Manual Upload" || source === "Imported Lead") return "bg-slate-100 text-slate-600";
  return "bg-amber-100 text-amber-800";
}

function StudentProfileModal({ lead, onClose }) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b bg-slate-50 p-4">
          <h3 className="flex items-center gap-2 font-black uppercase text-slate-700">
            <Smartphone size={18} className="text-primary" /> {t("Student Profile")}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-danger" aria-label={t("Close")}>
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          {lead.questionnaire?.code && <QuestionnaireCard q={lead.questionnaire} className="mb-5" />}
          <AdmissionForm lead={lead} onDone={onClose} />
        </div>
      </div>
    </div>
  );
}

function LeadRow({ lead, onSave }) {
  const t = useT();
  const [status, setStatus] = useState(lead.status);
  const [remark, setRemark] = useState("");
  const [date, setDate] = useState(toLocalInput(lead.followUpDate));
  const [modal, setModal] = useState(null); // "profile" | "timeline"
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(lead.status);
    setDate(toLocalInput(lead.followUpDate));
  }, [lead.status, lead.followUpDate]);

  const phone = leadPhone(lead);
  const updatedToday = remarkUpdatedToday(lead);
  const dirty = status !== lead.status || remark.trim() !== "" || date !== toLocalInput(lead.followUpDate);
  const rowTone = isTodayIST(lead.followUpDate) ? "bg-rose-50/60 border-l-4 border-rose-400" : updatedToday ? "bg-green-50 border-l-4 border-green-400" : "";

  const save = async () => {
    if (status === "Not Picked" && !canMarkDead(lead)) {
      toast.error(t(`A lead can be marked dead only after ${DEAD_LEAD_MIN_DAYS} days of follow-up.`));
      return;
    }
    setSaving(true);
    const ok = await onSave(lead, {
      status,
      remark: remark.trim() || undefined,
      followUpDate: date ? new Date(date).toISOString() : null,
    });
    setSaving(false);
    if (ok) setRemark("");
  };

  return (
    <tr className={`align-top transition-colors hover:bg-primary-light/40 ${rowTone}`}>
      <td className="p-3">
        <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase text-slate-900">
          <User size={11} className="text-slate-400" /> {lead.name}
        </p>
        {phone && (
          <div className="mt-1.5 flex items-center gap-2">
            <a href={`tel:${phone}`} className="flex items-center gap-1 rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-primary hover:underline">
              <Phone size={9} /> {phone}
            </a>
            <a href={`https://wa.me/${String(phone).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-emerald-500 transition hover:scale-110" aria-label="WhatsApp">
              <FaWhatsapp size={16} />
            </a>
          </div>
        )}
        {lead.source && <span className={`mt-1.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${sourceTone(lead.source)}`}>{lead.source}</span>}
        {lead.questionnaire?.code && (
          <p className="mt-1 max-w-[180px] truncate text-[10px] font-semibold text-violet-700" title={t("Open the student profile to see all answers")}>
            {t("Questionnaire")}: {[lead.questionnaire.budget, lead.questionnaire.score].filter(Boolean).join(" · ")}
          </p>
        )}
        {lead.sourceDetails?.page && (
          <p className="mt-1 max-w-[180px] truncate text-[10px] text-slate-400" title={lead.sourceDetails.page}>
            {t("From")}: {lead.sourceDetails.page}
            {lead.sourceDetails.utmSource ? ` · ${lead.sourceDetails.utmSource}` : ""}
          </p>
        )}
      </td>
      <td className="p-3">
        {lead.course && (
          <p className="flex items-center gap-1 text-[10px] font-black uppercase text-primary">
            <BookOpen size={11} /> {lead.course}
          </p>
        )}
        {lead.universityName && (
          <p className="mt-1 flex items-center gap-1 text-[9px] font-bold uppercase text-slate-600">
            <GraduationCap size={10} /> {lead.universityName}
          </p>
        )}
        {lead.city && (
          <p className="mt-1 flex items-center gap-1 text-[9px] font-bold uppercase text-slate-500">
            <MapPin size={10} /> {lead.city}
          </p>
        )}
        {lead.coupon?.code && (
          <p className="mt-1 inline-flex items-center gap-1 rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[9px] font-bold text-orange-700" title={[lead.coupon.course, lead.coupon.university].filter(Boolean).join(" · ")}>
            <TicketPercent size={10} /> {lead.coupon.code} · {lead.coupon.label}
          </p>
        )}
      </td>
      <td className="p-2">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${control} font-bold`} aria-label={t("Status")}>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{t(statusLabel(s))}</option>
          ))}
        </select>
      </td>
      <td className="space-y-1 p-2">
        <div className="flex flex-wrap gap-1">
          {updatedToday && <span className="rounded border border-green-300 bg-green-100 px-1.5 py-0.5 text-[9px] font-black text-green-700">✓ {t("Updated today")}</span>}
          <span className="rounded border border-blue-200 bg-blue-100 px-1.5 py-0.5 text-[9px] font-black text-blue-700">{remarkCount(lead)} {t("updates")}</span>
        </div>
        <p className="max-h-12 overflow-y-auto whitespace-pre-wrap rounded border border-blue-100 bg-blue-50/50 p-1 text-[10px] font-semibold text-blue-900">{latestRemark(lead) || t("No remarks")}</p>
        <input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder={t("Add new remark…")} className={control} />
      </td>
      <td className="p-2">
        <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className={control} aria-label={t("Next follow-up")} />
      </td>
      <td className="p-3">
        <div className="flex justify-center gap-2">
          <button disabled={!dirty || saving} onClick={save} className="rounded-md bg-primary px-3 py-1.5 text-white shadow-sm active:scale-90 disabled:opacity-25" title={t("Save")}>
            <Save size={13} />
          </button>
          <button onClick={() => setModal("profile")} className="rounded-md bg-accent px-3 py-1.5 text-[11px] font-bold text-white shadow-sm active:scale-90">
            {t("View")}
          </button>
          <button onClick={() => setModal("timeline")} className="rounded-md bg-indigo-500 px-3 py-1.5 text-white shadow-sm active:scale-90" title={t("Activity timeline")}>
            <Clock size={13} />
          </button>
        </div>
        {modal === "profile" && <StudentProfileModal lead={lead} onClose={() => setModal(null)} />}
        {modal === "timeline" && <LeadTimelineModal leadId={lead._id} onClose={() => setModal(null)} />}
      </td>
    </tr>
  );
}

/** loading: a request is running; pending: nothing has loaded yet (first load / refresh). */
export default function LeadTable({ leads, loading, pending = false, onSave, bare = false }) {
  const t = useT();
  const heads = ["Lead details", "Course & location", "Status", "Remark", "Next follow-up", "Action"];
  return (
    <div className={`${bare ? "" : "cv-card "}overflow-x-auto transition-opacity ${loading && !pending ? "pointer-events-none opacity-40" : ""}`}>
      <table className="cv-table w-full min-w-[1100px] text-[11px]">
        <thead className="border-b bg-slate-50 text-left font-bold uppercase text-slate-500">
          <tr>
            {heads.map((h) => (
              <th key={h} className={`p-3 ${h === "Action" ? "text-center" : ""}`}>{t(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pending ? (
            Array.from({ length: 6 }, (_, i) => (
              <tr key={i} aria-hidden="true">
                {heads.map((h) => (
                  <td key={h} className="p-3">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  </td>
                ))}
              </tr>
            ))
          ) : leads.length ? (
            leads.map((l) => <LeadRow key={l._id} lead={l} onSave={onSave} />)
          ) : (
            <tr>
              <td colSpan={6} className="p-10 text-center text-sm font-bold text-slate-400">{t("No leads found")}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
