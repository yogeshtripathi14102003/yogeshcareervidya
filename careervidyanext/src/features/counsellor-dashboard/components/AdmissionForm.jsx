"use client";
// One admission form for the whole counsellor dashboard.
//   <AdmissionForm />                    — "Referral & Admission" page (with referral field)
//   <AdmissionForm lead={lead} onDone /> — pre-filled from a lead (Leads → View)
import { BookOpen, Calendar, CreditCard, Headphones, Layers, Mail, MapPin, Percent, Phone, Save, School, User, Users } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useAdmissionForm } from "../hooks/useAdmissionForm.js";

const ctl = "w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 read-only:bg-slate-50 read-only:text-slate-500 disabled:bg-slate-50";

function Field({ icon: Icon, label, name, values, set, type = "text", required, readOnly, options, disabled }) {
  const t = useT();
  const id = `adm-${name}`;
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {t(label)} {required && <span className="text-danger">*</span>}
      </span>
      <span className="relative block">
        <Icon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        {options ? (
          <select id={id} value={values[name]} onChange={(e) => set(name, e.target.value)} required={required} disabled={disabled || !options.length} className={ctl}>
            <option value="">{t("Select…")}</option>
            {options.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input id={id} type={type} value={values[name]} onChange={(e) => set(name, e.target.value)} required={required} readOnly={readOnly} min={type === "number" ? 0 : undefined} className={ctl} />
        )}
      </span>
    </label>
  );
}

function Section({ title, children }) {
  const t = useT();
  return (
    <fieldset className="rounded-xl border border-slate-200 p-4">
      <legend className="px-2 text-xs font-black uppercase tracking-wider text-primary">{t(title)}</legend>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );
}

export default function AdmissionForm({ lead, onDone, withReferral = !lead }) {
  const t = useT();
  const { values, set, options, submit, saving } = useAdmissionForm({ lead, onDone });
  const f = { values, set };

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Section title="Student details">
        <Field {...f} icon={User} label="Student name" name="studentName" required />
        <Field {...f} icon={Users} label="Father's name" name="fatherName" required />
        <Field {...f} icon={Users} label="Mother's name" name="motherName" required />
        <Field {...f} icon={CreditCard} label="Aadhaar number" name="adhraNumber" required />
        <Field {...f} icon={Calendar} label="Date of birth" name="dob" type="date" required />
        <Field {...f} icon={Mail} label="Email" name="email" type="email" required />
        <Field {...f} icon={Phone} label="Phone" name="phone" type="tel" required />
        <Field {...f} icon={MapPin} label="City" name="city" />
        {withReferral && <Field {...f} icon={Users} label="Referral name" name="refrelname" />}
      </Section>

      <Section title="Programme">
        <Field {...f} icon={School} label="University" name="universityName" options={options.universities} required />
        <Field {...f} icon={BookOpen} label="Course" name="course" options={options.courses} required />
        <Field {...f} icon={Layers} label="Specialization" name="branch" options={options.branches} required />
        {withReferral && <Field {...f} icon={Layers} label="Semester" name="semester" options={["1", "2", "3", "4", "5", "6", "7", "8"]} />}
        <Field {...f} icon={Headphones} label="Counsellor" name="counselorName" readOnly />
        <Field {...f} icon={Calendar} label="Admission date" name="admissionDate" type="date" required />
      </Section>

      <Section title="Standard fees">
        <Field {...f} icon={CreditCard} label="Semester fee" name="semesterFees" type="number" readOnly />
        <Field {...f} icon={Layers} label="Semester count" name="semesterCount" type="number" />
        <Field {...f} icon={CreditCard} label="Registration fee" name="registrationFee" type="number" readOnly />
        <Field {...f} icon={CreditCard} label="Exam fee" name="examFees" type="number" readOnly />
        <Field {...f} icon={CreditCard} label="Total fees" name="totalFees" type="number" readOnly />
      </Section>

      <Section title="Closing fees (agreed with student)">
        <Field {...f} icon={CreditCard} label="Semester fee" name="c_semesterFees" type="number" />
        <Field {...f} icon={Layers} label="Semester count" name="c_semesterCount" type="number" />
        <Field {...f} icon={CreditCard} label="Registration fee" name="c_registrationFee" type="number" />
        <Field {...f} icon={CreditCard} label="Exam fee" name="c_examFees" type="number" />
        <Field {...f} icon={Percent} label="Discount" name="c_discount" type="number" />
        <Field {...f} icon={CreditCard} label="Closing total" name="c_totalFees" type="number" readOnly />
      </Section>

      <div className="flex justify-end">
        <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[image:var(--cv-grad-cta)] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60">
          <Save size={16} /> {saving ? t("Saving…") : t("Submit admission")}
        </button>
      </div>
    </form>
  );
}
