"use client";
// Counsellor "Leads" work screen. Data/actions: useCounsellorLeads.
// UI pieces: LeadStatusTiles, TodayReport, LeadTable (features/counsellor-dashboard);
// filter bar + pagination are the shared dashboard ones.
import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { ActionButton, DataPanel, DateRange, FilterBar, PageHeader, RefreshButton, TablePagination } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { LEADS_PER_PAGE, LeadStatusTiles, LeadTable, TodayReport, useCounsellorLeads } from "@/features/counsellor-dashboard";

export default function CounsellorLeadsPage() {
  const t = useT();
  const L = useCounsellorLeads();
  // The date range is applied once both ends are picked (or both cleared).
  const [draft, setDraft] = useState({ fromDate: "", toDate: "" });
  const onDate = (key, value) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if ((next.fromDate && next.toDate) || (!next.fromDate && !next.toDate)) L.applyRange(next);
  };
  const dirty = !!(L.search || L.status || draft.fromDate || draft.toDate);
  const clear = () => {
    setDraft({ fromDate: "", toDate: "" });
    L.applyRange({ fromDate: "", toDate: "" });
    L.setSearch("");
    L.setStatus("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads"
        subtitle={`${L.total} ${t("leads")}`}
        actions={
          <ActionButton icon={FileSpreadsheet} variant="success" onClick={L.exportExcel} disabled={L.exporting}>
            {L.exporting ? "Processing…" : "Export Excel"}
          </ActionButton>
        }
      />

      <LeadStatusTiles total={L.total} stats={L.stats} active={L.status} onSelect={L.setStatus} />
      <TodayReport todayStats={L.todayStats} todayDate={L.todayDate} />

      <DataPanel
        title={L.status ? `${t("Leads")} · ${t(L.status)}` : "All leads"}
        count={L.total}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden items-center gap-3 text-[11px] font-semibold text-slate-500 md:flex">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-sm border border-rose-400 bg-rose-200" /> {t("Follow-up today")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-sm border border-green-400 bg-green-200" /> {t("Remark updated today")}
              </span>
            </span>
            <RefreshButton query={L.query} />
          </div>
        }
      >
        <FilterBar search={L.search} onSearch={L.setSearch} searchPlaceholder="Search by name or phone…" dirty={dirty} onClear={clear}>
          <DateRange from={draft.fromDate} to={draft.toDate} fromKey="fromDate" toKey="toDate" onChange={onDate} />
          {draft.fromDate && !draft.toDate && <span className="text-[11px] font-semibold text-amber-600">{t("Pick an end date")}</span>}
        </FilterBar>
        <LeadTable bare leads={L.leads} loading={L.query.isFetching} pending={L.query.isPending} onSave={L.save} />
        <TablePagination page={L.page} pageSize={LEADS_PER_PAGE} total={L.total} onPage={L.setPage} />
      </DataPanel>
    </div>
  );
}
