"use client";
// "Share your query" popup (home page, once per session). Seven fields only:
// name, email, mobile, city, course, branch/specialization, message.
// Submits through the shared enquiry hook (same backend + CRM lead as every enquiry form).
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useFormContext, useWatch } from "react-hook-form";
import { BookOpen, CheckCircle2, GraduationCap, Mail, MapPin, MessageSquare, Phone, Send, ShieldCheck, User, X } from "lucide-react";
import { Form, z } from "@/components/forms";
import { useCourseOptions } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { ENQUIRY_DEFAULTS, enquirySchema, useEnquiry } from "@/features/enquiry";
import { useAuth } from "@/context/AuthContext.jsx";

const SESSION_KEY = "cv_query_popup_shown";

// Every field in this popup is required (as marked on the form).
const querySchema = enquirySchema.extend({
  city: z.string().trim().min(2, "Please enter your city").max(100),
  message: z.string().trim().min(3, "Please write your message").max(2000),
});

/* Orange ring logo (desktop + mobile) */
function CircleLogo({ className = "" }) {
  return (
    <div
      className={`flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white ${className}`}
      style={{ border: "3px solid var(--cv-accent)", boxShadow: "0 4px 14px rgba(193, 83, 4, 0.25)" }}
    >
      <Image src="/images/n12.png" alt="Career Vidya" width={120} height={58} priority className="h-auto w-[88%] scale-110 object-contain" />
    </div>
  );
}

/* Label + icon + input/select/textarea, wired to the form. */
function Field({ label, name, icon: Icon, as = "input", className = "", children, ...props }) {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name]?.message;
  const id = `qp-${name}`;
  const Tag = as;
  const isSelect = as === "select";
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[12px] font-semibold" style={{ color: "var(--cv-neutral-dark)" }}>
        {label} <span style={{ color: "var(--cv-accent)" }}>*</span>
      </label>
      <div className="relative">
        <Icon size={15} className={`pointer-events-none absolute left-3 z-10 ${as === "textarea" ? "top-3.5" : "top-1/2 -translate-y-1/2"}`} style={{ color: "var(--cv-neutral-mid)" }} aria-hidden="true" />
        <Tag
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`qp-field w-full rounded-[10px] py-2 pl-9 text-[13px] outline-none ${isSelect ? "appearance-none pr-9 disabled:opacity-60" : "pr-3"} ${as === "textarea" ? "resize-none" : ""} ${error ? "qp-field--bad" : ""}`}
          {...register(name, name === "mobile" ? { setValueAs: (v) => String(v || "").replace(/\D/g, "").slice(-10) } : undefined)}
          {...props}
        >
          {children}
        </Tag>
        {isSelect && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]" style={{ color: "var(--cv-neutral-mid)" }}>▼</span>}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function QueryFields() {
  const t = useT();
  const { control, setValue, formState: { isSubmitting } } = useFormContext();
  const course = useWatch({ control, name: "course" });
  const { courses, specializations, loading } = useCourseOptions(course);
  useEffect(() => setValue("branch", ""), [course, setValue]);
  const opt = (o) => (typeof o === "string" ? { value: o, label: o } : o);

  return (
    <>
      <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
        <Field label={t("Full name")} name="name" icon={User} placeholder="e.g. Rahul Sharma" autoComplete="name" />
        <Field label={t("Email address")} name="email" icon={Mail} type="email" placeholder="e.g. rahul@gmail.com" autoComplete="email" />
        <Field label={t("Mobile number")} name="mobile" icon={Phone} type="tel" inputMode="numeric" maxLength={10} placeholder={t("10-digit number")} autoComplete="tel-national" />
        <Field label={t("City")} name="city" icon={MapPin} placeholder="e.g. New Delhi" autoComplete="address-level2" />
        <Field label={t("Course interested in")} name="course" icon={GraduationCap} as="select">
          <option value="">{loading ? t("Loading…") : t("Select a course")}</option>
          {courses.map(opt).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Field>
        <Field label={t("Branch / specialization")} name="branch" icon={BookOpen} as="select" disabled={!course}>
          <option value="">{course ? t("Select a specialization") : t("Choose a course first")}</option>
          {specializations.map(opt).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Field>
        <Field label={t("Your message")} name="message" icon={MessageSquare} as="textarea" rows={3} placeholder={t("e.g. I want to know about MBA fees and admission dates")} className="sm:col-span-2" />
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
        style={{ background: "linear-gradient(180deg, var(--cv-accent), var(--cv-accent-dark))" }}
      >
        {isSubmitting ? t("Sending…") : t("Send message")} <Send size={16} aria-hidden="true" />
      </button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px]" style={{ color: "var(--cv-neutral-mid)" }}>
        <ShieldCheck size={13} aria-hidden="true" /> {t("Your details are safe with us and never shared.")}
      </p>
    </>
  );
}

export default function QueryPopup() {
  const t = useT();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [showPopup, setShowPopup] = useState(false);
  const [sent, setSent] = useState(false);
  const handleClose = useCallback(() => setShowPopup(false), []);
  const enquiry = useEnquiry({ source: "query-popup", onSuccess: () => { setSent(true); setTimeout(handleClose, 2200); } });

  /* Show once per session (flag is set only when the popup actually opens).
     Never for someone who is logged in: we already have their details. */
  useEffect(() => {
    if (authLoading || isAuthenticated) return undefined;
    if (sessionStorage.getItem(SESSION_KEY) === "true") return undefined;
    const timer = setTimeout(() => {
      sessionStorage.setItem(SESSION_KEY, "true");
      setShowPopup(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, [authLoading, isAuthenticated]);

  /* logged in meanwhile (e.g. in the sign-up form): close the query popup */
  useEffect(() => {
    if (isAuthenticated) setShowPopup(false);
  }, [isAuthenticated]);

  /* Close on Esc + lock background scroll while open */
  useEffect(() => {
    if (!showPopup) return undefined;
    const onKey = (e) => e.key === "Escape" && handleClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showPopup, handleClose]);

  if (!showPopup) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-3"
      style={{ background: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(6px)" }}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-label={t("Share your query")}
    >
      <div
        className="relative flex max-h-[94dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-slideUpMobile sm:rounded-2xl md:flex-row md:animate-fadeIn"
        style={{ border: "2px solid var(--cv-accent)" }}
      >
        <button type="button" onClick={handleClose} aria-label={t("Close")} className="qp-close absolute right-3 top-3 z-[110] flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white shadow-sm transition-colors">
          <X size={17} />
        </button>

        {/* LEFT PANEL (desktop) */}
        <div className="hidden w-[35%] shrink-0 flex-col justify-between p-6 md:flex" style={{ background: "var(--cv-primary-light)" }}>
          <div>
            <CircleLogo className="ml-1.5 mt-1.5" />
            <h2 className="mt-5 text-[20px] font-bold leading-tight" style={{ color: "var(--cv-primary)" }}>{t("Talk to Our")}</h2>
            <h2 className="text-[20px] font-bold leading-tight" style={{ color: "var(--cv-accent)" }}>{t("Career Advisor")}</h2>
            <p className="mt-2 text-[13px] leading-relaxed" style={{ color: "var(--cv-neutral-mid)" }}>{t("Personalized guidance for courses, fees & admissions.")}</p>
          </div>
          <div className="mt-4 flex items-end justify-center">
            <Image src="/images/inquiry.png" alt="" width={200} height={200} className="object-contain" />
          </div>
        </div>

        {/* RIGHT PANEL (form) */}
        <div className="w-full overflow-y-auto bg-white p-4 sm:p-5 md:p-6" style={{ color: "var(--cv-neutral-dark)" }}>
          <div className="mb-3 flex items-center gap-3 pr-10 md:hidden">
            <CircleLogo className="!h-11 !w-11 !border-2" />
            <div>
              <p className="text-[14px] font-bold leading-tight" style={{ color: "var(--cv-primary)" }}>{t("Talk to Our")} <span style={{ color: "var(--cv-accent)" }}>{t("Career Advisor")}</span></p>
              <p className="text-[12px]" style={{ color: "var(--cv-neutral-mid)" }}>{t("Personalized guidance for courses, fees & admissions.")}</p>
            </div>
          </div>

          <h3 className="pr-10 text-[18px] font-bold md:text-[20px]" style={{ color: "var(--cv-primary)" }}>{t("Share your query")}</h3>
          <p className="mb-3 mt-0.5 text-[12px]" style={{ color: "var(--cv-neutral-mid)" }}>{t("Fill in your details and we will get back to you.")}</p>

          {sent ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <CheckCircle2 size={44} className="text-emerald-600" aria-hidden="true" />
              <p className="font-semibold text-slate-800">{t("Thank you! Our counsellor will contact you shortly.")}</p>
            </div>
          ) : (
            <Form schema={querySchema} defaultValues={ENQUIRY_DEFAULTS} onSubmit={(v) => enquiry.mutateAsync(v).catch(() => {})} className="">
              <QueryFields />
            </Form>
          )}
        </div>
      </div>

      <style jsx global>{`
        .qp-field {
          border: 1.5px solid var(--cv-neutral-border);
          border-left: 4px solid var(--cv-primary);
          color: var(--cv-neutral-dark);
          background: #fff;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .qp-field::placeholder { color: #9ca3af; font-size: 12.5px; }
        .qp-field:hover:not(:disabled) { border-color: var(--cv-accent); border-left-color: var(--cv-accent); }
        .qp-field:focus {
          border-color: var(--cv-accent);
          border-left-color: var(--cv-accent);
          background: #fffaf5;
          box-shadow: 0 0 0 3px rgba(193, 83, 4, 0.15);
        }
        .qp-field--bad { border-color: #dc2626 !important; border-left-color: #dc2626 !important; background: #fef2f2; }
        .qp-field:disabled { background: #f8fafc; border-left-color: var(--cv-neutral-border); }
        .qp-close { border: 1px solid var(--cv-neutral-border); color: var(--cv-neutral-mid); }
        .qp-close:hover { color: var(--cv-accent); border-color: var(--cv-accent); }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideUpMobile { from { opacity: 0; transform: translateY(30%); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
        .animate-slideUpMobile { animation: slideUpMobile 0.4s ease-out forwards; }
        @media (min-width: 768px) { .md\\:animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; } }
        @media (prefers-reduced-motion: reduce) { .animate-fadeIn, .animate-slideUpMobile { animation: none; } }
      `}</style>
    </div>
  );
}
