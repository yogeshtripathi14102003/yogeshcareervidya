"use client";
import { useApiQuery } from "@/hooks";
import { counsellorService } from "@/services";

/** Performance metrics for a date range + working-hours summary. */
export function useMyPerformance({ fromDate, toDate } = {}) {
  const params = { fromDate: fromDate || undefined, toDate: toDate || undefined };
  const metrics = useApiQuery(["counsellor", "analytics", params], () => counsellorService.myAnalytics(params));
  const hours = useApiQuery(["counsellor", "hours"], counsellorService.myHours, { staleTime: 5 * 60 * 1000 });
  return { metrics, hours, data: metrics.data || null };
}
