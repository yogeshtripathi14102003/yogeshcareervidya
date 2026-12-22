"use client";
// State + rules for the counsellor admission form (one form for "Referral &
// Admission" and the lead "View" pop-up). University -> course -> branch come
// from the admin fee table; picking a branch fills the fees; totals update live.
import { useEffect, useMemo, useState } from "react";
import { useApiMutation, useApiQuery } from "@/hooks";
import { useAuth } from "@/context/AuthContext.jsx";
import { admissionFeeService, leadAdmissionService } from "@/services";

const today = () => new Date().toISOString().split("T")[0];

export const ADMISSION_EMPTY = {
  studentName: "", fatherName: "", motherName: "", adhraNumber: "", dob: "", email: "", city: "", phone: "",
  refrelname: "", universityName: "", course: "", branch: "", semester: "",
  semesterFees: "", semesterCount: "", registrationFee: "", examFees: "", totalFees: "",
  admissionDate: today(), counselorName: "",
  c_semesterFees: "", c_semesterCount: "", c_registrationFee: "", c_examFees: "", c_discount: "", c_totalFees: "",
};

const n = (v) => Number(v || 0);
const total = (sem, count, reg, exam, discount = 0) => String(Math.max(0, n(sem) * n(count) + n(reg) + n(exam) * n(count) - n(discount)));
const uniq = (arr) => [...new Set(arr.filter(Boolean))];
const FEE_RESET = { semesterFees: "", semesterCount: "", registrationFee: "", examFees: "", totalFees: "" };

function fromLead(lead, counselorName) {
  return {
    ...ADMISSION_EMPTY,
    admissionDate: today(),
    counselorName,
    ...(lead ? { studentName: lead.name || "", email: lead.email || "", phone: lead.phone || "", city: lead.city || "" } : {}),
  };
}

export function useAdmissionForm({ lead, onDone } = {}) {
  const { user } = useAuth();
  const [values, setValues] = useState(() => fromLead(lead, user?.name || ""));
  useEffect(() => setValues((v) => ({ ...v, counselorName: user?.name || v.counselorName })), [user?.name]);

  const fees = useApiQuery(["admission-fees"], admissionFeeService.list, { staleTime: 10 * 60 * 1000 });
  const table = fees.data || [];

  const options = useMemo(() => {
    const byUni = table.filter((r) => r.universityName === values.universityName);
    return {
      universities: uniq(table.map((r) => r.universityName)),
      courses: uniq(byUni.map((r) => r.course)),
      branches: uniq(byUni.filter((r) => r.course === values.course).map((r) => r.branch)),
    };
  }, [table, values.universityName, values.course]);

  const set = (name, value) =>
    setValues((prev) => {
      let next = { ...prev, [name]: value ?? "" };
      if (name === "universityName") next = { ...next, course: "", branch: "", ...FEE_RESET };
      if (name === "course") next = { ...next, branch: "", ...FEE_RESET };
      if (name === "branch") {
        const row = table.find((r) => r.universityName === prev.universityName && r.course === prev.course && r.branch === value);
        if (row) {
          const first = row.semesterFees?.[0] || {};
          const reg = first.registrationFee ?? row.registrationFee ?? 0;
          const exam = first.examFee ?? row.examFee ?? 0;
          const sem = first.fee ?? 0;
          next = { ...next, semesterFees: sem, registrationFee: reg, examFees: exam, c_semesterFees: sem, c_registrationFee: reg, c_examFees: exam };
        }
      }
      next.totalFees = total(next.semesterFees, next.semesterCount, next.registrationFee, next.examFees);
      next.c_totalFees = total(next.c_semesterFees, next.c_semesterCount, next.c_registrationFee, next.c_examFees, next.c_discount);
      return next;
    });

  const submit = useApiMutation((body) => leadAdmissionService.create(body), {
    success: "Admission submitted successfully!",
    invalidate: [["admissions"]],
    onSuccess: () => {
      setValues(fromLead(lead, user?.name || ""));
      onDone?.();
    },
  });

  return { values, set, options, fees, submit: () => submit.mutate(values), saving: submit.isPending };
}
