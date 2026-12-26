"use client";
// Taking a Career Finder test: intro → one question at a time → result report.
// Only for logged-in users. Answers are kept in this tab while answering, so a
// reload does not lose them.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Clock, ListChecks, Loader2, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useApiQuery } from "@/hooks";
import { assessmentService } from "@/services";
import { getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";
import { reportHref } from "./AssessmentCards.jsx";

const storeKey = (slug) => `cv-test:${slug}`;

export default function TestPlayer({ slug }) {
  const t = useT();
  const { isAuthenticated, isLoading } = useAuth();
  const { openAuth } = useAuthDialog();

  if (isLoading) return <Centered><Loader2 className="h-6 w-6 animate-spin text-primary" /></Centered>;
  if (!isAuthenticated)
    return (
      <Centered>
        <div className="w-full max-w-md rounded-2xl border border-neutral-border bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-extrabold text-neutral-dark">{t("Log in to take this test")}</h1>
          <p className="mt-2 text-sm text-neutral-mid">{t("Your answers and report are saved to your account, so you can see them any time.")}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={() => openAuth({ mode: "register", onSuccess: () => {} })} className="cv-btn-cta rounded-lg px-5 py-2.5 text-sm font-bold">
              {t("Sign up & start")}
            </button>
            <button type="button" onClick={() => openAuth({ mode: "login", onSuccess: () => {} })} className="rounded-lg border border-neutral-border px-5 py-2.5 text-sm font-bold text-neutral-dark hover:bg-neutral-light">
              {t("Login")}
            </button>
          </div>
        </div>
      </Centered>
    );
  return <Player slug={slug} />;
}

function Player({ slug }) {
  const t = useT();
  const router = useRouter();
  const q = useApiQuery(["assessments", "take", slug], () => assessmentService.take(slug), { retry: false, staleTime: 5 * 60_000 });
  const test = q.data;
  const questions = useMemo(() => test?.questions || [], [test]);

  const [step, setStep] = useState(-1); // -1 intro, 0..n-1 questions
  const [answers, setAnswers] = useState({}); // questionId -> [optionIds]
  const [sending, setSending] = useState(false);

  // pick up where they left off
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey(slug)) || "null");
      if (saved?.answers) {
        setAnswers(saved.answers);
        if (Number.isInteger(saved.step)) setStep(saved.step);
      }
    } catch {
      /* ignore */
    }
  }, [slug]);
  useEffect(() => {
    try {
      sessionStorage.setItem(storeKey(slug), JSON.stringify({ step, answers }));
    } catch {
      /* ignore */
    }
  }, [slug, step, answers]);

  if (q.isPending) return <Centered><Loader2 className="h-6 w-6 animate-spin text-primary" /></Centered>;
  if (q.isError || !test)
    return (
      <Centered>
        <div className="text-center">
          <p className="font-semibold text-neutral-dark">{t("This test is not available right now.")}</p>
          <Link href="/why-careervidya/career-finder" className="mt-3 inline-block text-sm font-bold text-primary hover:underline">
            {t("See all tests")}
          </Link>
        </div>
      </Centered>
    );

  const total = questions.length;
  const current = questions[Math.min(step, total - 1)];
  const picked = (current && answers[current._id]) || [];
  const answeredCount = questions.filter((x) => answers[x._id]?.length).length;
  const pct = step < 0 ? 0 : Math.round((answeredCount / total) * 100);

  const choose = (optId) => {
    setAnswers((a) => {
      const cur = a[current._id] || [];
      const next = current.multiple ? (cur.includes(optId) ? cur.filter((x) => x !== optId) : [...cur, optId]) : [optId];
      return { ...a, [current._id]: next };
    });
    // single choice: move on by itself after a short beat
    if (!current.multiple && step < total - 1) setTimeout(() => setStep((s) => (s === step ? s + 1 : s)), 260);
  };

  const finish = async () => {
    const missing = questions.findIndex((x) => !answers[x._id]?.length);
    if (missing >= 0) {
      setStep(missing);
      return toast.error(t("Please answer this question"));
    }
    setSending(true);
    try {
      const report = await assessmentService.submit(slug, questions.map((x) => ({ question: x._id, options: answers[x._id] })));
      sessionStorage.removeItem(storeKey(slug));
      router.push(reportHref(report._id));
    } catch (err) {
      toast.error(getErrorMessage(err, t("Could not get your result. Please try again.")));
      setSending(false);
    }
  };

  /* ── intro ── */
  if (step < 0)
    return (
      <section className="mx-auto max-w-3xl px-4 pb-28 pt-10 sm:py-14">
        <div className="overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-white via-primary-light to-accent-light p-6 shadow-sm sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary shadow-sm">
            <Sparkles className="h-3.5 w-3.5" /> {t("Career Finder")}
          </span>
          <h1 className="mt-4 text-2xl font-black leading-tight text-neutral-dark sm:text-3xl">{test.title}</h1>
          {test.description && <p className="mt-3 text-sm leading-relaxed text-neutral-mid sm:text-base">{test.description}</p>}
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold text-neutral-dark">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 shadow-sm">
              <ListChecks className="h-4 w-4 text-primary" /> {total} {t("questions")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 shadow-sm">
              <Clock className="h-4 w-4 text-primary" /> {test.durationMin} {t("min")}
            </span>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-neutral-mid">
            {[t("There are no right or wrong answers. Pick what feels most like you."), t("You can go back and change an answer any time."), t("Your report shows the career path that fits you best.")].map((x) => (
              <li key={x} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {x}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setStep(answeredCount && answeredCount < total ? answeredCount : 0)} className="cv-btn-cta mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold">
            {answeredCount ? t("Continue the test") : t("Start the test")} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    );

  /* ── a question ── */
  const last = step === total - 1;
  return (
    <section className="mx-auto max-w-3xl px-4 pb-28 pt-8 sm:py-12">
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-neutral-mid">
          <span className="truncate pr-3">{test.title}</span>
          <span className="shrink-0">
            {t("Question")} {step + 1} / {total}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-neutral-border/60" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500" style={{ width: `${Math.max(pct, 3)}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-border bg-white p-5 shadow-sm sm:p-7">
        {current.section && <span className="mb-3 inline-block rounded-full bg-accent-light px-2.5 py-1 text-[11px] font-bold text-accent-dark">{current.section}</span>}
        <h2 className="text-lg font-extrabold leading-snug text-neutral-dark sm:text-xl">{current.text}</h2>
        {(current.hint || current.multiple) && <p className="mt-1.5 text-xs text-neutral-mid">{current.hint || t("You can pick more than one.")}</p>}

        <div className="mt-5 grid gap-2.5" role={current.multiple ? "group" : "radiogroup"}>
          {current.options.map((o, i) => {
            const on = picked.includes(o._id);
            return (
              <button
                key={o._id}
                type="button"
                role={current.multiple ? "checkbox" : "radio"}
                aria-checked={on}
                onClick={() => choose(o._id)}
                className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition ${on ? "border-primary bg-primary-light text-primary" : "border-neutral-border bg-white text-neutral-dark hover:border-primary/40 hover:bg-neutral-light"}`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center text-[11px] font-bold ${current.multiple ? "rounded-md" : "rounded-full"} ${on ? "bg-primary text-white" : "border border-neutral-border text-neutral-mid"}`}>
                  {on ? <Check className="h-3.5 w-3.5" /> : String.fromCharCode(65 + i)}
                </span>
                {o.text}
              </button>
            );
          })}
        </div>

        <div className="mt-7 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-border px-4 py-2.5 text-sm font-bold text-neutral-dark hover:bg-neutral-light">
            <ArrowLeft className="h-4 w-4" /> {t("Back")}
          </button>
          {last ? (
            <button type="button" onClick={finish} disabled={sending || !picked.length} className="cv-btn-cta inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold disabled:opacity-50">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {t("See my result")}
            </button>
          ) : (
            <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!picked.length} className="cv-btn-cta inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-sm font-bold disabled:opacity-50">
              {t("Next")} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Centered({ children }) {
  return <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">{children}</div>;
}
