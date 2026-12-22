"use client";
// Team-lead view of their counsellors (read-only) + Excel reports.
import { useState } from "react";
import { CalendarDays, FileSpreadsheet, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Skeleton } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { LEAD_STATUSES, TeamMemberCard, exportMemberReport, exportTeamReport, fetchMemberLeads, statusLabel, useMyTeam } from "@/features/counsellor-dashboard";

const ctl = "rounded-lg border bg-white px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-primary";

export default function MyTeamPage() {
  const t = useT();
  const { authLoading, isLead, team, members, statsById } = useMyTeam();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "", fromDate: "", toDate: "" });
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch {
      toast.error(t("Could not create the report"));
    } finally {
      setBusy(false);
    }
  };

  const memberReport = (m) =>
    run(async () => {
      const leads = await fetchMemberLeads(m._id, {
        status: filters.status || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
      });
      if (!leads.length) return toast.info(t("No leads found for this report"));
      await exportMemberReport(m, statsById[m._id], leads);
    });

  if (authLoading) return <Skeleton className="h-40 w-full" />;

  if (!isLead) {
    return (
      <div className="cv-card p-10 text-center">
        <Users className="mx-auto mb-3 text-slate-300" size={40} />
        <p className="text-sm text-slate-500">{t("You are not set as a team lead. Ask an admin if you think this is wrong.")}</p>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const shown = members.filter((m) => !q || m.name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q) || String(m.phone || "").includes(q));
  const dirty = search || filters.status || filters.fromDate || filters.toDate;

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Team"
        subtitle="View-only: editing stays with each counsellor or an admin."
        actions={
          <button
            onClick={() => run(() => exportTeamReport(members, statsById, (id) => fetchMemberLeads(id)))}
            disabled={busy || !members.length}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <FileSpreadsheet size={14} /> {busy ? t("Generating…") : t("Team report")}
          </button>
        }
      />

      <div className="cv-card flex flex-wrap items-center gap-2 p-3">
        <label className="relative min-w-[200px] flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search member by name, email, phone…")} className={`${ctl} w-full bg-slate-50 pl-9`} />
        </label>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} className={ctl} aria-label={t("Status")}>
          <option value="">{t("All statuses")}</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{t(statusLabel(s))}</option>
          ))}
        </select>
        <span className="flex items-center gap-1 text-xs">
          <CalendarDays size={12} className="text-slate-400" />
          <input type="date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} className={ctl} aria-label={t("From")} />
          <span className="text-slate-400">{t("to")}</span>
          <input type="date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} className={ctl} aria-label={t("To")} />
        </span>
        {dirty && (
          <button
            onClick={() => {
              setSearch("");
              setFilters({ status: "", fromDate: "", toDate: "" });
            }}
            className="flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
          >
            <X size={11} /> {t("Clear")}
          </button>
        )}
      </div>

      {team.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : !shown.length ? (
        <div className="cv-card">
          <EmptyState message={members.length ? "No members match your search." : "No counsellors are assigned to your team yet."} />
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((m) => (
            <TeamMemberCard key={m._id} member={m} stats={statsById[m._id]} filters={filters} onReport={memberReport} busy={busy} />
          ))}
        </div>
      )}
    </div>
  );
}
