"use client";
// Data + actions for the counsellor "Leads" work screen.
// Saving a lead patches it in place (the list keeps its order) and nudges the
// status counters locally, so the screen never jumps while someone is calling.
import { useCallback, useState } from "react";
import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useApiQuery, useDebounce } from "@/hooks";
import { leadService } from "@/services";
import { getErrorMessage } from "@/lib/api";
import { exportLeadsToExcel, todayIST } from "../lib/leadUtils.js";

export const LEADS_PER_PAGE = 30;

const bump = (stats = [], status, by) => {
  const next = stats.map((s) => ({ ...s }));
  const row = next.find((s) => s._id === status);
  if (row) row.count = Math.max(0, row.count + by);
  else if (by > 0) next.push({ _id: status, count: by });
  return next;
};

export function useCounsellorLeads() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatusRaw] = useState("");
  const [search, setSearchRaw] = useState("");
  const [range, setRange] = useState({ fromDate: "", toDate: "" });
  const [exporting, setExporting] = useState(false);
  const q = useDebounce(search.trim(), 350);

  const filters = {
    searchTerm: q || undefined,
    status: status || undefined,
    fromDate: range.fromDate || undefined,
    toDate: range.toDate || undefined,
  };
  const key = ["leads", "counsellor", { ...filters, page }];
  const query = useApiQuery(key, () => leadService.counsellorList({ ...filters, page, limit: LEADS_PER_PAGE }), {
    placeholderData: keepPreviousData,
  });
  const data = query.data || {};
  const total = data.totalOverall || data.total || 0;

  const setStatus = (s) => {
    setStatusRaw(s);
    setPage(1);
  };
  const setSearch = (s) => {
    setSearchRaw(s);
    setPage(1);
  };
  const applyRange = (r) => {
    setRange(r);
    setPage(1);
  };

  const save = useCallback(
    async (lead, changes) => {
      try {
        const res = await leadService.update(lead._id, changes);
        const updated = res?.data || {};
        qc.setQueryData(key, (old) => {
          if (!old) return old;
          const moved = changes.status && changes.status !== lead.status;
          return {
            ...old,
            data: old.data.map((l) =>
              l._id === lead._id
                ? {
                    ...l,
                    ...updated,
                    remarkCount: updated.remarkCount ?? updated.followUpHistory?.length ?? l.remarkCount,
                    historyByDate: updated.historyByDate || l.historyByDate,
                    updatedAtIST: updated.updatedAtIST || l.updatedAtIST,
                  }
                : l
            ),
            stats: moved ? bump(bump(old.stats, lead.status, -1), changes.status, 1) : old.stats,
            todayStats: moved
              ? bump(bump(old.todayStats, lead.status, -1), changes.status, 1)
              : bump(old.todayStats, changes.status || lead.status, 1),
          };
        });
        toast.success("Lead updated");
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err) || "Update failed");
        return false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qc, JSON.stringify(key)]
  );

  const exportExcel = useCallback(async () => {
    setExporting(true);
    try {
      const res = await leadService.counsellorList({ ...filters, limit: "all" });
      const rows = res?.data || [];
      if (!rows.length) return toast.info("No data to download");
      const label = range.fromDate && range.toDate ? `${range.fromDate}_to_${range.toDate}` : "All";
      await exportLeadsToExcel(rows, `Leads_${status || "All"}_${label}.xlsx`);
    } catch (err) {
      toast.error(getErrorMessage(err) || "Export failed");
    } finally {
      setExporting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filters), status, range]);

  return {
    query,
    leads: data.data || [],
    total,
    totalPages: Math.max(1, Math.ceil(total / LEADS_PER_PAGE)),
    stats: data.stats || [],
    todayStats: data.todayStats || [],
    todayDate: data.todayDateIST || todayIST(),
    page,
    setPage,
    status,
    setStatus,
    search,
    setSearch,
    range,
    applyRange,
    save,
    exportExcel,
    exporting,
  };
}
