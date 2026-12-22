"use client";
// All data for the admin overview page. Each section is its own query, so one
// failing API (e.g. a sub-admin without analytics access) doesn't blank the page.
import { useMemo } from "react";
import { useApiQuery } from "@/hooks";
import { applicationService, dashboardService, enquiryService, studentService, visitorService } from "@/services";

const LIVE_REFRESH_MS = 30 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATE_KEYS = ["createdAt", "created_at", "createdDate", "created_on", "date", "timestamp"];

const dateOf = (row) => {
  for (const k of DATE_KEYS) if (row?.[k]) return new Date(row[k]);
  return null;
};

/** Counts rows per month for the current year: [{ month: "Jan", students: 4, queries: 9 }, …] */
export function monthlySeries(series, year = new Date().getFullYear()) {
  const out = MONTHS.map((month) => ({ month }));
  for (const [key, rows] of Object.entries(series)) {
    out.forEach((m) => { m[key] = 0; });
    for (const row of rows || []) {
      const d = dateOf(row);
      if (d && d.getFullYear() === year) out[d.getMonth()][key] += 1;
    }
  }
  return out;
}

/** Last `days` days of visits, oldest first, with missing days filled as 0. */
export function lastDays(daily, days = 14) {
  const byDate = new Map((daily || []).map((d) => [d._id?.date || d._id, d.count]));
  const out = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), visits: byDate.get(key) || 0 });
  }
  return out;
}

export function useAdminOverview() {
  const live = useApiQuery(["admin", "overview", "live"], dashboardService.summary, {
    refetchInterval: LIVE_REFRESH_MS,
    staleTime: LIVE_REFRESH_MS,
    retry: 0,
  });
  const visitors = useApiQuery(["admin", "overview", "visitors"], visitorService.daily, { retry: 0 });
  const totalVisits = useApiQuery(["admin", "overview", "visitors-total"], visitorService.total, { retry: 0 });
  const applications = useApiQuery(["admin", "overview", "applications"], applicationService.list, { retry: 0 });
  const students = useApiQuery(["admin", "overview", "students"], studentService.list, { retry: 0 });
  const queries = useApiQuery(["admin", "overview", "queries"], enquiryService.list, { retry: 0 });

  const applicationStats = useMemo(() => {
    const rows = applications.data || [];
    const count = (s) => rows.filter((r) => r.status === s).length;
    return {
      total: rows.length,
      breakdown: [
        { name: "Pending", value: count("Pending"), color: "#f59e0b" },
        { name: "Hired", value: count("Hired"), color: "#10b981" },
        { name: "Rejected", value: count("Rejected"), color: "#f43f5e" },
      ],
    };
  }, [applications.data]);

  const monthly = useMemo(
    () => monthlySeries({ students: students.data, queries: queries.data }),
    [students.data, queries.data]
  );
  const visitTrend = useMemo(() => lastDays(visitors.data, 14), [visitors.data]);

  const refetchAll = () => [live, visitors, totalVisits, applications, students, queries].forEach((q) => q.refetch());

  return {
    live,
    totalVisits,
    visitors: { ...visitors, trend: visitTrend },
    applications: { ...applications, stats: applicationStats },
    monthly: { isPending: students.isPending || queries.isPending, isLoading: students.isLoading || queries.isLoading, isError: students.isError && queries.isError, refetch: () => { students.refetch(); queries.refetch(); }, data: monthly },
    refetchAll,
    isFetching: [live, visitors, applications, students, queries].some((q) => q.isFetching),
    updatedAt: live.dataUpdatedAt || visitors.dataUpdatedAt,
  };
}
