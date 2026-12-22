"use client";
import { useMemo } from "react";
import { useApiQuery } from "@/hooks";
import { leadAdmissionService } from "@/services";

/** Admissions the backend lets this counsellor see, filtered by text + month (1–12). */
export function useMyAdmissions({ search = "", month = "" } = {}) {
  const query = useApiQuery(["admissions", "mine"], () => leadAdmissionService.list());
  const all = query.data || [];
  const items = useMemo(() => {
    const s = search.trim().toLowerCase();
    return all.filter((a) => {
      if (s && !(a.studentName?.toLowerCase().includes(s) || a.course?.toLowerCase().includes(s) || a.phone?.includes(s))) return false;
      if (month && (!a.admissionDate || new Date(a.admissionDate).getMonth() + 1 !== Number(month))) return false;
      return true;
    });
  }, [all, search, month]);
  return { query, items, total: all.length };
}
