"use client";
// Dropdown data for the sign-up form (courses + specializations, subsidies,
// states + districts). Cached by React Query, so opening the form again is instant.
import { useMemo } from "react";
import { useApiQuery, useCourseOptions } from "@/hooks";
import { contentService, offerService, universityService } from "@/services";

const HOUR = 60 * 60 * 1000;
const asArray = (r, ...keys) => {
  if (Array.isArray(r)) return r;
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k];
  return [];
};

const norm = (v) => String(v || "").trim().toLowerCase();
/** Universities that list the chosen course (all of them when none do, or no course is chosen). */
const universitiesFor = (list, course) => {
  const c = norm(course);
  const offering = c ? list.filter((u) => (u.courses || []).some((n) => { const x = norm(n); return x === c || (x.length > 2 && c.length > 2 && (x.includes(c) || c.includes(x))); })) : [];
  return (offering.length ? offering : list).map((u) => ({ value: u._id, label: u.name }));
};

export function useSignupOptions({ course, state, enabled = true } = {}) {
  const courseOpts = useCourseOptions(course, { enabled });
  const subsidies = useApiQuery(["signup", "subsidies"], () => offerService.byType("subsidy"), { staleTime: HOUR, enabled });
  const states = useApiQuery(["signup", "states"], () => contentService.states().then((r) => asArray(r, "states", "data")), { staleTime: HOUR, enabled });
  const universities = useApiQuery(["options", "universities"], () => universityService.options(), { staleTime: HOUR, enabled });
  const districts = useApiQuery(
    ["signup", "districts", state],
    () => contentService.districts(state).then((r) => asArray(r, "districts", "data")),
    { staleTime: HOUR, enabled: enabled && !!state }
  );

  return useMemo(
    () => ({
      courses: courseOpts.courses,
      courseId: courseOpts.selectedId,
      specializations: courseOpts.specializations,
      universities: universitiesFor(universities.data || [], course),
      subsidies: (subsidies.data || []).map((o) => `${o.provider} ₹${o.amount} ${o.eligibility}`.trim()),
      states: (states.data || []).map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean),
      districts: (districts.data || []).map((d) => (typeof d === "string" ? d : d?.name)).filter(Boolean),
      loading: courseOpts.loading || states.isLoading,
    }),
    [courseOpts, subsidies.data, states.data, districts.data, states.isLoading, universities.data, course]
  );
}
