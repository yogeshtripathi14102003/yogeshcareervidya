"use client";
// Counsellor document portal: own admissions list, filters, and uploads.
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation, useApiQuery } from "@/hooks";
import { leadAdmissionService } from "@/services";
import { admissionMonth, docCounts, studentDocState } from "../lib/documentUtils.js";

const KEY = ["admissions", "mine", "documents"];

export function useDocumentPortal() {
  const qc = useQueryClient();
  // The backend scopes this list to the logged-in counsellor.
  const query = useApiQuery(KEY, () => leadAdmissionService.list());
  const all = useMemo(() => query.data || [], [query.data]);

  const [tab, setTab] = useState("all");
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const tabCounts = useMemo(() => {
    const c = { all: all.length, verified: 0, pending: 0, rejected: 0, noDocs: 0 };
    for (const s of all) c[studentDocState(s)] += 1;
    return c;
  }, [all]);

  const students = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((s) => {
      if (tab !== "all" && studentDocState(s) !== tab) return false;
      if (month && admissionMonth(s) !== month) return false;
      if (q && !(s.studentName?.toLowerCase().includes(q) || String(s.adhraNumber || "").trim() === q || String(s.phone || "").includes(q))) return false;
      return true;
    });
  }, [all, tab, month, search]);

  const monthStats = useMemo(() => {
    if (!month) return null;
    const inMonth = all.filter((s) => admissionMonth(s) === month);
    return {
      admissions: inMonth.length,
      pendingDocs: inMonth.reduce((n, s) => n + docCounts(s.documents).pending, 0),
      totalDocs: inMonth.reduce((n, s) => n + (s.documents?.length || 0), 0),
      verified: inMonth.filter((s) => studentDocState(s) === "verified").length,
    };
  }, [all, month]);

  const selected = all.find((s) => s._id === selectedId) || null;

  const upload = useApiMutation(
    ({ id, files }) => {
      const fd = new FormData();
      files.forEach((f) => fd.append("documents", f));
      return leadAdmissionService.uploadDocuments(id, fd);
    },
    {
      success: "Documents uploaded. The admin has been notified.",
      onSuccess: (r, { id }) => {
        if (Array.isArray(r?.allDocuments)) {
          qc.setQueryData(KEY, (old) => (old || []).map((s) => (s._id === id ? { ...s, documents: r.allDocuments } : s)));
        } else {
          qc.invalidateQueries({ queryKey: KEY });
        }
      },
    }
  );

  return { query, all, students, tab, setTab, tabCounts, month, setMonth, search, setSearch, monthStats, selected, select: setSelectedId, upload };
}
