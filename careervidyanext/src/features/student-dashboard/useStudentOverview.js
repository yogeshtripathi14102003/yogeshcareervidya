"use client";
// Real numbers for the student home page (profile, applications, questions).
import { useMemo } from "react";
import { useApiQuery } from "@/hooks";
import { qaService, studentService } from "@/services";

// Profile fields a complete account has (same as the sign-up form).
const PROFILE_FIELDS = ["name", "email", "mobileNumber", "dob", "gender", "course", "branch", "state", "city", "addresses"];

export function useStudentOverview() {
  const profile = useApiQuery(["student", "me"], studentService.me, { retry: 0 });
  const courses = useApiQuery(["student", "applied-courses"], studentService.appliedCourses, { retry: 0 });
  const questions = useApiQuery(["student", "my-questions"], () => qaService.mine({ limit: 5 }), { retry: 0 });

  const completion = useMemo(() => {
    const p = profile.data;
    if (!p) return null;
    const filled = PROFILE_FIELDS.filter((f) => String(p[f] ?? "").trim()).length;
    return Math.round((filled / PROFILE_FIELDS.length) * 100);
  }, [profile.data]);

  const qList = questions.data?.data || [];
  return {
    profile,
    completion,
    courses: { ...courses, list: courses.data || [] },
    questions: { ...questions, list: qList, total: questions.data?.total ?? qList.length },
  };
}
