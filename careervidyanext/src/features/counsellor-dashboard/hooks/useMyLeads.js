"use client";
// The signed-in counsellor's leads + accurate per-status counts (counted on
// the server across ALL their leads, not just the page that was loaded).
import { useMemo } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { useApiMutation, useApiQuery } from "@/hooks";
import { leadService } from "@/services";
import { LEAD_STATUSES, monthRange } from "../constants.js";

export function useMyLeads({ month, status, search, page = 1, limit = 25 } = {}) {
  const params = { ...monthRange(month), page, limit, ...(status ? { status } : {}), ...(search ? { searchTerm: search } : {}) };
  const query = useApiQuery(["leads", "mine", params], () => leadService.list(params), { placeholderData: keepPreviousData });

  const counts = useMemo(() => {
    const c = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]));
    for (const row of query.data?.stats || []) c[row._id || "New"] = (c[row._id || "New"] || 0) + row.count;
    return c;
  }, [query.data]);

  return {
    query,
    leads: query.data?.data || [],
    total: query.data?.total ?? 0,
    totalPages: query.data?.totalPages ?? 1,
    counts,
  };
}

/** Save status / remark / next follow-up for one lead; refreshes every lead list. */
export function useUpdateLead() {
  return useApiMutation(({ id, ...body }) => leadService.update(id, body), {
    success: "Lead updated",
    invalidate: [["leads"]],
  });
}
