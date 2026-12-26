"use client";
// A student's Career Finder report: best-match path, why, careers and courses to
// look at, and how they scored on every path. Only the student (or staff) can open it.
import Link from "next/link";
import { ArrowRight, Briefcase, Download, GraduationCap, Loader2, Lock, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { assessmentService } from "@/services";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";
import { testHref } from "./AssessmentCards.jsx";

export default function ReportView({ id }) {
  const t = useT();
  const { isAuthenticated, isLoading } = useAuth();
  const { openAuth } = useAuthDialog();
  const q = useApiQuery(["assessments", "report", id], () => assessmentService.report(id), { enabled: isAuthenticated, retry: false });

  if (isLoading || (isAuthenticated && q.isPending)) return <Centered><Loader2 className="h-6 w-6 animate-spin text-primary" /></Centered>;
  if (!isAuthenticated)
    return (
      <Centered>
        <div className="max-w-sm text-center">
          <Lock className="mx-auto mb-3 h-6 w-6 text-primary" />
          <p className="font-semibold text-neutral-dark">{t("Log in to see your report")}</p>
          <button type="button" onClick={() => openAuth({ mode: "login", onSuccess: () => {} })} className="cv-btn-cta mt-4 rounded-lg px-5 py-2.5 text-sm font-bold">
            {t("Login")}
          </button>
        </div>
      </Centered>
    );
  if (q.isError || !q.data)
    return (
      <Centered>
        <div className="text-center">
          <p className="font-semibold text-neutral-dark">{t("This report was not found.")}</p>
          <Link href="/why-careervidya/career-finder" className="mt-3 inline-block text-sm font-bold text-primary hover:underline">
            {t("See all tests")}
          </Link>
        </div>
      </Centered>
    );

  const r = q.data;
  const top = r.top || {};
  const color = top.color || "#0b3d91";
  const best = r.scores?.[0];

  return (
    <section className="cv-report mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-mid">
        <span>
          {r.assessment?.title} · {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
        </span>
        <button type="button" onClick={() => window.print()} className="cv-no-print inline-flex items-center gap-1.5 rounded-lg border border-neutral-border bg-white px-3 py-1.5 font-semibold text-neutral-dark hover:bg-neutral-light">
          <Download className="h-3.5 w-3.5" /> {t("Download report")}
        </button>
      </div>

      {/* best match */}
      <div className="overflow-hidden rounded-3xl border bg-white shadow-sm" style={{ borderColor: `${color}33` }}>
        <div className="p-6 text-white sm:p-8" style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)` }}>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            <Trophy className="h-3.5 w-3.5" /> {t("Your best match")}
          </span>
          <h1 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">{top.name}</h1>
          {best && (
            <p className="mt-2 text-sm font-semibold text-white/90">
              {best.percent}% {t("match")}
            </p>
          )}
        </div>
        <div className="space-y-6 p-6 sm:p-8">
          {(r.resultIntro || top.summary) && (
            <div className="space-y-2 text-sm leading-relaxed text-neutral-dark sm:text-base">
              {r.resultIntro && <p className="text-neutral-mid">{r.resultIntro}</p>}
              {top.summary && <p>{top.summary}</p>}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            {top.careers?.length > 0 && (
              <div>
                <h2 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold text-neutral-dark">
                  <Briefcase className="h-4 w-4" style={{ color }} /> {t("Careers you can aim for")}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {top.careers.map((c) => (
                    <span key={c} className="rounded-full border border-neutral-border bg-neutral-light px-3 py-1 text-xs font-semibold text-neutral-dark">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {top.courses?.length > 0 && (
              <div>
                <h2 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold text-neutral-dark">
                  <GraduationCap className="h-4 w-4" style={{ color }} /> {t("Courses to look at")}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {top.courses.map((c, i) =>
                    top.courseSlugs?.[i] ? (
                      <Link key={c} href={`/course/${top.courseSlugs[i]}`} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold hover:opacity-80" style={{ borderColor: `${color}55`, color }}>
                        {c} <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span key={c} className="rounded-full border border-neutral-border bg-neutral-light px-3 py-1 text-xs font-semibold text-neutral-dark">
                        {c}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* every path */}
      <div className="rounded-2xl border border-neutral-border bg-white p-6 sm:p-8">
        <h2 className="mb-5 text-base font-extrabold text-neutral-dark">{t("How you matched every path")}</h2>
        <ul className="space-y-4">
          {(r.scores || []).map((s, i) => (
            <li key={s.key}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className={`font-semibold ${i === 0 ? "text-neutral-dark" : "text-neutral-mid"}`}>{s.name}</span>
                <span className="font-bold text-neutral-dark">{s.percent}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-neutral-border/50">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(s.percent, 2)}%`, background: i === 0 ? color : "#94a3b8" }} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* next steps */}
      <div className="cv-no-print grid gap-3 sm:grid-cols-3">
        <Link href="/find-your-best-fit-university" className="flex items-center gap-3 rounded-2xl border border-neutral-border bg-white p-4 text-sm font-bold text-neutral-dark hover:border-primary/40">
          <Sparkles className="h-5 w-5 shrink-0 text-accent" /> {t("Find the best university for this path")}
        </Link>
        <Link href="/contact-us" className="flex items-center gap-3 rounded-2xl border border-neutral-border bg-white p-4 text-sm font-bold text-neutral-dark hover:border-primary/40">
          <GraduationCap className="h-5 w-5 shrink-0 text-primary" /> {t("Talk to a career counsellor, free")}
        </Link>
        {r.assessment?.slug && (
          <Link href={testHref(r.assessment.slug)} className="flex items-center gap-3 rounded-2xl border border-neutral-border bg-white p-4 text-sm font-bold text-neutral-dark hover:border-primary/40">
            <RotateCcw className="h-5 w-5 shrink-0 text-neutral-mid" /> {t("Take the test again")}
          </Link>
        )}
      </div>

      <style jsx global>{`
        @media print {
          header,
          footer,
          .cv-no-print,
          .cv-bottom-nav,
          .cv-float-wa,
          .cv-chat-fab,
          .cv-chat-teaser,
          [aria-label="Share your query"] {
            display: none !important;
          }
          .cv-report {
            padding: 0 !important;
          }
          * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </section>
  );
}

function Centered({ children }) {
  return <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">{children}</div>;
}
