"use client";
// The site-wide enquiry form. Same fields and look everywhere.
//   <EnquiryForm source="contact-page" />     compact: fewer columns for sidebars
//   layout="inquiry": two columns, no city, short message box (home "Inquiry" card)
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckCircle2, Send } from "lucide-react";
import { Form, PhoneField, SelectField, SubmitButton, TextField, TextareaField } from "@/components/forms";
import { useCourseOptions } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { ENQUIRY_DEFAULTS, enquirySchema } from "../schema.js";
import { useEnquiry } from "../useEnquiry.js";

function Fields({ compact, layout }) {
  const t = useT();
  const { control, setValue } = useFormContext();
  const course = useWatch({ control, name: "course" });
  const { courses, specializations, loading } = useCourseOptions(course);
  useEffect(() => setValue("branch", ""), [course, setValue]);

  if (layout === "inquiry") {
    return (
      <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
        <TextField name="name" label={t("Full name")} required autoComplete="name" placeholder={t("Your name")} />
        <TextField name="email" type="email" label={t("Email")} required autoComplete="email" placeholder="you@example.com" />
        <PhoneField name="mobile" label={t("Mobile number")} />
        <SelectField name="course" label={t("Course")} required options={courses} placeholder={loading ? t("Loading…") : t("Select")} />
        <SelectField name="branch" label={t("Specialization")} required options={specializations} placeholder={course ? t("Select") : t("Choose a course first")} disabled={!course} className="sm:col-span-2" />
        <TextareaField name="message" label={t("Message")} rows={2} className="sm:col-span-2" placeholder={t("How can we help?")} />
      </div>
    );
  }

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

export default function EnquiryForm({ source, compact = false, layout, defaults, onSuccess, submitLabel = "Submit enquiry" }) {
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
      <Fields compact={compact} layout={layout} />
      <SubmitButton variant="accent" icon={<Send size={16} />}>{t(submitLabel)}</SubmitButton>
    </Form>
  );
}
