"use client";
// Answers from the "Suggest me a university" questionnaire, for CRM screens.
// Takes lead.questionnaire (counsellor) or a full UniversitySuggestion (admin).
import { ClipboardList, ShieldCheck, ShieldAlert } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";

const label = (v) => (v && typeof v === "object" ? v.label : v) || "";

export function questionnaireRows(q) {
  if (!q) return [];
  const full = "courseName" in q; // UniversitySuggestion document
  const spec = full ? (q.helpMeDecide ? "Help me decide" : q.specializationName) : q.specialization;
  const working = full ? (q.working ? "Working" : "Not working") : q.workingStatus;
  return [
    ["Degree", label(q.degree)],
    ["Course", full ? q.courseName : q.course],
    ["Specialization", spec],
    ["Working", working],
    ["Budget", label(q.budget)],
    ["Current salary", label(q.currentSalary)],
    [working === "Working" ? "Target salary" : "Expected salary", label(q.targetSalary)],
    ["Percentage", label(q.score)],
    ["Work experience", working === "Working" ? label(q.experience) : ""],
  ].filter(([, v]) => v);
}

export default function QuestionnaireCard({ q, className = "" }) {
  const t = useT();
  if (!q) return null;
  const verified = q.otpVerified ?? (q.phoneVerified || q.emailVerified);
  const via = q.otpChannel === "sms" ? t("mobile") : q.otpChannel === "email" ? t("email") : "";
  const when = q.submittedAt || q.createdAt;
  return (
    <section className={`rounded-xl border border-violet-200 bg-violet-50/50 p-4 ${className}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h4 className="flex items-center gap-1.5 text-sm font-bold text-violet-900"><ClipboardList size={16} aria-hidden="true" /> {t("Suggest-me-a-university answers")}</h4>
        {q.code && <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-violet-700">{q.code}</span>}
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${verified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
          {verified ? <ShieldCheck size={12} aria-hidden="true" /> : <ShieldAlert size={12} aria-hidden="true" />}
          {verified ? `${t("OTP verified")}${via ? ` (${via})` : ""}` : t("Not verified")}
        </span>
        {when && <span className="text-[11px] text-slate-500">{new Date(when).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>}
      </div>
      <dl className="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
        {questionnaireRows(q).map(([k, v]) => (
          <div key={k}>
            <dt className="text-slate-500">{t(k)}</dt>
            <dd className="font-semibold text-slate-800">{t(v)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
