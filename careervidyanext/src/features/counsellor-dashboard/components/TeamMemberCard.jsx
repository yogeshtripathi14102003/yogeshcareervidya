"use client";
// One collapsible team-member card: status, key numbers, and (when open) their leads.
import { useMemo, useState } from "react";
import { AlertTriangle, Award, CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, Download, Mail, Phone, PhoneCall, Timer, TrendingUp, UserPlus, Users } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useMemberLeads } from "../hooks/useMyTeam.js";
import { STATUS_COLORS, statusLabel } from "../lib/leadUtils.js";
import { fmtDateTimeIST } from "../lib/teamReports.js";

const PER_PAGE = 40;

function Mini({ icon: Icon, label, value, tone = "text-slate-600" }) {
  const t = useT();
  return (
    <span className="flex items-center gap-1.5 text-xs">
      {Icon && <Icon size={11} className={tone} />}
      <span className="font-semibold text-slate-500">{t(label)}:</span>
      <span className={`font-black ${tone}`}>{value}</span>
    </span>
  );
}

function Action({ icon: Icon, label, value, cls }) {
  const t = useT();
  return (
    <div className={`flex items-center gap-2 rounded-lg border p-2.5 ${cls}`}>
      <Icon size={14} />
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t(label)}</p>
        <p className="text-lg font-black leading-tight">{value}</p>
      </div>
    </div>
  );
}

/** filters: { status, fromDate, toDate } applied to the member's leads */
export default function TeamMemberCard({ member, stats, filters, onReport, busy }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const leadsQ = useMemberLeads(member._id, open);
  const leads = leadsQ.data || [];
  const s = stats || {};
  const pending = (s.pendingCalls || 0) + (s.overdueCalls || 0) + (s.freshUncontacted || 0);
  const online = !!member.isOnline;

  const filtered = useMemo(() => {
    const from = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00+05:30`) : null;
    const to = filters.toDate ? new Date(`${filters.toDate}T23:59:59.999+05:30`) : null;
    return leads.filter((l) => {
      if (filters.status && l.status !== filters.status) return false;
      const d = new Date(l.createdAt);
      return !(from && d < from) && !(to && d > to);
    });
  }, [leads, filters]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);

  return (
    <article className="cv-card overflow-hidden">
      <div className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50" role="button" tabIndex={0} onClick={() => setOpen((o) => !o)} onKeyDown={(e) => e.key === "Enter" && setOpen((o) => !o)}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-slate-800">{member.name}</p>
            <span className={`h-2 w-2 rounded-full ${online ? "animate-pulse bg-green-500" : "bg-slate-300"}`} />
            <span className={`text-[10px] font-bold ${online ? "text-green-600" : "text-slate-400"}`}>{t(online ? "Online" : "Offline")}</span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${member.status === "active" ? "border-green-200 bg-green-50 text-green-700" : "border-slate-200 bg-slate-100 text-slate-500"}`}>{member.status}</span>
            {pending > 0 && <span className="rounded border border-amber-200 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">{pending} {t("to act on")}</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
            <span className="flex items-center gap-1"><Mail size={11} /> {member.email}</span>
            {member.phone && <span className="flex items-center gap-1"><Phone size={11} /> {member.phone}</span>}
          </div>
          <p className="mt-1 text-[10px] text-slate-400">
            {t("Last login")}: {fmtDateTimeIST(member.lastLogin)}
            {member.lastLogout && ` · ${t("Last logout")}: ${fmtDateTimeIST(member.lastLogout)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onReport(member);
            }}
            disabled={busy}
            className="flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            <Download size={11} /> {t("Report")}
          </button>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-2 border-t bg-slate-50/60 px-4 py-2 md:grid-cols-5">
          <Mini icon={Clock} label="Today" value={`${s.hours?.today ?? 0}h`} tone="text-primary" />
          <Mini icon={AlertTriangle} label="Pending" value={s.pendingCalls || 0} tone="text-amber-600" />
          <Mini icon={Award} label="Admissions" value={s.admissions || 0} tone="text-emerald-600" />
          <Mini icon={TrendingUp} label="Conversion" value={`${s.conversionRate || 0}%`} tone="text-indigo-600" />
          <Mini icon={Users} label="Total leads" value={s.totalLeads || 0} />
        </div>
      )}

      {open && (
        <div className="space-y-4 border-t bg-slate-50 p-4">
          {stats && (
            <>
              <div className="grid gap-2 md:grid-cols-3">
                <Action icon={CalendarCheck} label="Pending calls" value={s.pendingCalls || 0} cls="border-amber-200 bg-amber-50 text-amber-700" />
                <Action icon={Timer} label="Overdue calls" value={s.overdueCalls || 0} cls="border-rose-200 bg-rose-50 text-rose-700" />
                <Action icon={UserPlus} label="Fresh / uncontacted" value={s.freshUncontacted || 0} cls="border-blue-200 bg-blue-50 text-blue-700" />
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <Mini label="Calls done" value={s.callsDone || 0} tone="text-primary" />
                <Mini label="Follow-ups" value={s.followUps || 0} tone="text-indigo-600" />
                <Mini label="Lost leads" value={s.lostLeads || 0} tone="text-rose-600" />
                <Mini label="Avg response" value={s.avgResponseMinutes != null ? `${s.avgResponseMinutes}m` : "—"} />
                <Mini label="Avg resolution" value={s.avgResolutionHours != null ? `${s.avgResolutionHours}h` : "—"} />
                <Mini label="Week hours" value={`${s.hours?.thisWeek ?? 0}h`} tone="text-primary" />
                <Mini label="Month hours" value={`${s.hours?.thisMonth ?? 0}h`} tone="text-primary" />
                <Mini label="All time" value={`${s.hours?.allTime ?? 0}h`} />
              </div>
            </>
          )}

          <div>
            <p className="mb-2 flex items-center gap-1 text-[11px] font-black uppercase text-slate-600">
              <PhoneCall size={12} /> {t("Leads")}
              <span className="ml-1 font-bold normal-case text-slate-400">
                ({filtered.length} / {leads.length})
              </span>
            </p>
            {leadsQ.isLoading ? (
              <p className="text-xs text-slate-400">{t("Loading leads…")}</p>
            ) : leadsQ.isError ? (
              <p className="text-xs text-danger">{t("Could not load this member's leads.")}</p>
            ) : !filtered.length ? (
              <p className="text-xs text-slate-400">{t(leads.length ? "No leads match the current filters." : "No leads assigned yet.")}</p>
            ) : (
              <>
                <div className="overflow-x-auto rounded-lg border bg-white">
                  <table className="w-full text-xs">
                    <thead className="border-b bg-slate-50 text-left text-[10px] font-black uppercase text-slate-500">
                      <tr>
                        {["#", "Name", "Phone", "Status", "City", "Course", "Remarks", "Last update"].map((h) => (
                          <th key={h} className="p-2">{t(h)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((l, i) => (
                        <tr key={l._id} className="hover:bg-blue-50/30">
                          <td className="p-2 font-bold text-slate-400">{(cur - 1) * PER_PAGE + i + 1}</td>
                          <td className="p-2 font-bold text-slate-800">{l.name}</td>
                          <td className="p-2"><a href={`tel:${l.phone}`} className="font-semibold text-primary hover:underline">{l.phone}</a></td>
                          <td className="p-2"><span className={`rounded border px-1.5 py-0.5 text-[9px] font-black uppercase ${STATUS_COLORS[l.status] || "border-slate-200 bg-slate-50 text-slate-500"}`}>{t(statusLabel(l.status))}</span></td>
                          <td className="p-2 text-slate-600">{l.city || "—"}</td>
                          <td className="p-2 text-slate-600">{l.course || "—"}</td>
                          <td className="p-2 text-center"><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-black">{l.remarkCount || 0}</span></td>
                          <td className="p-2 text-[10px] text-slate-500">{l.updatedAtIST || fmtDateTimeIST(l.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pages > 1 && (
                  <div className="mt-3 flex items-center justify-between rounded-lg border bg-white px-3 py-2 text-[11px]">
                    <span className="font-semibold text-slate-500">{(cur - 1) * PER_PAGE + 1}–{Math.min(cur * PER_PAGE, filtered.length)} / {filtered.length}</span>
                    <div className="flex items-center gap-2">
                      <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="rounded border p-1.5 disabled:opacity-30" aria-label={t("Previous")}><ChevronLeft size={14} /></button>
                      <span className="font-bold">{cur} / {pages}</span>
                      <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="rounded border p-1.5 disabled:opacity-30" aria-label={t("Next")}><ChevronRight size={14} /></button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
