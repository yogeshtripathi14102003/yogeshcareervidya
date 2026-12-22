"use client";
// The site-wide enquiry form. Same fields and look everywhere.
//   <EnquiryForm source="contact-page" />     compact: fewer columns for sidebars
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckCircle2, Send } from "lucide-react";
import { Form, PhoneField, SelectField, SubmitButton, TextField, TextareaField } from "@/components/forms";
import { useCourseOptions } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { ENQUIRY_DEFAULTS, enquirySchema } from "../schema.js";
import { useEnquiry } from "../useEnquiry.js";

function Fields({ compact }) {
  const t = useT();
  const { control, setValue } = useFormContext();
  const course = useWatch({ control, name: "course" });
  const { courses, specializations, loading } = useCourseOptions(course);
  useEffect(() => setValue("branch", ""), [course, setValue]);

  return (
    <div className={`grid gap-x-4 gap-y-3 ${compact ? "" : "sm:grid-cols-2"}`}>
      <TextField name="name" label={t("Full name")} required autoComplete="name" />
      <TextField name="email" type="email" label={t("Email")} required autoComplete="email" />
      <PhoneField name="mobile" label={t("Mobile number")} />
      <TextField name="city" label={t("City")} autoComplete="address-level2" />
      <SelectField name="course" label={t("Course")} required options={courses} placeholder={loading ? t("Loading…") : t("Select…")} />
      <SelectField name="branch" label={t("Specialization")} required options={specializations} placeholder={course ? t("Select…") : t("Choose a course first")} disabled={!course} />
      <TextareaField name="message" label={t("Message")} rows={3} className={compact ? "" : "sm:col-span-2"} />
    </div>
  );
}

export default function EnquiryForm({ source, compact = false, defaults, onSuccess, submitLabel = "Submit enquiry" }) {
  const t = useT();
  const [sent, setSent] = useState(false);
  const enquiry = useEnquiry({ source, onSuccess: (...a) => { setSent(true); onSuccess?.(...a); } });

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <CheckCircle2 size={40} className="text-emerald-600" />
        <p className="font-semibold text-slate-800">{t("Thank you! Our counsellor will contact you shortly.")}</p>
        <button type="button" onClick={() => setSent(false)} className="text-sm font-semibold text-primary hover:underline">{t("Send another enquiry")}</button>
      </div>
    );
  }

  return (
    <Form schema={enquirySchema} defaultValues={{ ...ENQUIRY_DEFAULTS, ...defaults }} onSubmit={(v) => enquiry.mutateAsync(v).catch(() => {})}>
      <Fields compact={compact} />
      <SubmitButton variant="accent" icon={<Send size={16} />}>{t(submitLabel)}</SubmitButton>
    </Form>
  );
}
