"use client";
// "Remark history" audit: how many leads were called in a day / month / ever,
// which have no remark and which are untouched. Works on the counsellor's full pool.
import { useMemo, useState } from "react";
import { useApiQuery } from "@/hooks";
import { leadService } from "@/services";
import { hasNoRemark, scopedEntries } from "../lib/remarkUtils.js";
import { leadPhone, todayIST } from "../lib/leadUtils.js";

export const AUDIT_PAGE_SIZE = 20;

export function useRemarkAudit() {
  const query = useApiQuery(["leads", "audit"], () => leadService.counsellorList({ limit: "all" }).then((r) => r?.data || []), {
    staleTime: 60 * 1000,
  });
  const leads = query.data || [];
  const [scope, setScope] = useState("day");
  const [date, setDate] = useState(todayIST());
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo(() => leads.map((l) => ({ lead: l, entries: scopedEntries(l, scope, date) })), [leads, scope, date]);

  const stats = useMemo(() => {
    const touched = rows.filter((r) => r.entries.length).length;
    return {
      pool: leads.length,
      calls: rows.reduce((n, r) => n + r.entries.length, 0),
      touched,
      noRemark: leads.filter(hasNoRemark).length,
      untouched: leads.length - touched,
    };
  }, [rows, leads]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return rows.filter(({ lead, entries }) => {
      if (s && !(lead.name?.toLowerCase().includes(s) || String(leadPhone(lead)).includes(s))) return false;
      if (filter === "no_remark") return hasNoRemark(lead);
      if (filter === "interacted") return entries.length > 0;
      if (filter === "pending") return entries.length === 0;
      return true;
    });
  }, [rows, search, filter]);

  const reset = (fn) => (v) => {
    fn(v);
    setPage(1);
  };

  return {
    query,
    stats,
    rows: filtered.slice((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE),
    count: filtered.length,
    totalPages: Math.max(1, Math.ceil(filtered.length / AUDIT_PAGE_SIZE)),
    page,
    setPage,
    scope,
    setScope: reset(setScope),
    date,
    setDate: reset(setDate),
    filter,
    setFilter: reset(setFilter),
    search,
    setSearch: reset(setSearch),
    showNoRemark: filter === "no_remark",
  };
}
