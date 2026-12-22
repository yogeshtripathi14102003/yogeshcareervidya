"use client";
// Course names + the selected course's specializations, for any form's dropdowns.
// One cached request shared by every form on the site.
import { useMemo } from "react";
import { useApiQuery } from "./useApi.js";
import { courseService } from "@/services/catalog.service.js";

const HOUR = 60 * 60 * 1000;
const asArray = (r) => (Array.isArray(r) ? r : r?.data || r?.courses || []);
const specName = (s) => (typeof s === "string" ? s : s?.name || s?.title || "");

export function useCourseOptions(selectedCourse, { enabled = true } = {}) {
  const q = useApiQuery(["options", "courses"], () => courseService.list().then(asArray), { staleTime: HOUR, enabled });
  return useMemo(() => {
    const list = q.data || [];
    const selected = list.find((c) => c.name === selectedCourse);
    return {
      courses: list.map((c) => c.name).filter(Boolean),
      specializations: (selected?.specializations || []).map(specName).filter(Boolean),
      selectedId: selected?._id || "",
      loading: q.isLoading,
    };
  }, [q.data, q.isLoading, selectedCourse]);
}

export default useCourseOptions;
