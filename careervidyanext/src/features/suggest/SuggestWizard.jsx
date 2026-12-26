"use client";
import Image from "next/image";
// "Suggest me a university": one question at a time (degree → course → specialization →
// working → budget → salary → score → experience), then the only form — contact details —
// then OTP and the matched universities. Every option comes from the catalog
// (backend /api/v1/suggest + /catalog/specializations); answers survive a refresh.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Briefcase, Check, Compass, GraduationCap, HeartHandshake,
  IndianRupee, Loader2, Lock, Mail, Pencil, Percent, RotateCcw, Search, ShieldCheck, Sparkles, TrendingUp, UserRound,
} from "lucide-react";
import { useApiQuery, useOtp } from "@/hooks";
import { catalogService, contentService, suggestService } from "@/services";
import { getErrorMessage } from "@/lib/api";
import { getAuthSource, trackEvent } from "@/lib/analytics.js";
import { useT } from "@/context/PreferencesContext.jsx";
import { Logo, UniversityCard } from "@/features/catalog/components/Cards.jsx";

const STORE = "cv_suggest_v1";
const RESULT = "cv_suggest_result";
const HOUR = 60 * 60 * 1000;
const EMPTY = { degree: "", course: "", specialization: null, working: "", budget: "", currentSalary: "", targetSalary: "", score: "", experience: "", name: "", mobile: "", email: "", state: "", city: "" };

const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
const asArray = (r, ...keys) => {
  if (Array.isArray(r)) return r;
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k];
  return [];
};
const names = (list) => list.map((x) => (typeof x === "string" ? x : x?.name)).filter(Boolean);
const maskEmail = (e) => e.replace(/^(.{2})[^@]*(@.*)$/, "$1•••$2");
const labelOf = (list, key) => (list || []).find((o) => o.key === key)?.label || "";
const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// One short tip under each question.
const HINTS = {
  degree: { icon: GraduationCap, text: "We only show universities that actually offer your course online." },
  course: { icon: Compass, text: "Pick the course you want to study." },
  specialization: { icon: Sparkles, text: "Not sure yet? Pick “Help me decide” and a counsellor will guide you for free." },
  working: { icon: Briefcase, text: "Working professionals and freshers get different suggestions." },
  budget: { icon: IndianRupee, text: "This is the full course fee. Many universities also offer no-cost EMI." },
  salary: { icon: TrendingUp, text: "We use this to show programmes with the right return on your investment." },
  score: { icon: Percent, text: "Universities set a minimum percentage. We point out where you may not be eligible." },
  experience: { icon: Briefcase, text: "Some executive programmes need a few years of experience." },
  details: { icon: Mail, text: "We will show your matched universities right after a quick OTP check." },
  otp: { icon: ShieldCheck, text: "We verify every request so that only you receive your suggestions." },
};

function useStoredState() {
  const [state, setState] = useState({ answers: EMPTY, step: "degree", requestId: "" });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved?.answers) setState({ answers: { ...EMPTY, ...saved.answers }, step: saved.step === "otp" ? "details" : saved.step || "degree", requestId: saved.requestId || "" });
    } catch { /* ignore a broken saved copy */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORE, JSON.stringify(state));
  }, [state, ready]);
  return [state, setState, ready];
}

/** A tap-to-choose tile. `media` = optional logo/icon on the left. */
function Tile({ selected, onClick, media, title, sub, dashed = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${dashed ? "border-dashed" : ""} ${selected ? "border-[var(--cv-primary)] bg-[var(--cv-primary-light,#eef4ff)] shadow-sm ring-1 ring-[var(--cv-primary)]" : "border-slate-200 hover:border-[var(--cv-primary)]/40"}`}
    >
      {media}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-slate-900">{title}</span>
        {sub && <span className="mt-0.5 block text-xs text-slate-500">{sub}</span>}
      </span>
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${selected ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "border-slate-300 text-transparent group-hover:border-[var(--cv-primary)]/60"}`}>
        <Check size={12} strokeWidth={3} aria-hidden="true" />
      </span>
    </button>
  );
}

/** Picture card: icon/logo on white, name on a soft band. Used for courses and specializations. */
function IconCard({ selected, onClick, media, title, dashed = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-xl border bg-white text-center transition hover:-translate-y-0.5 hover:shadow-md ${dashed ? "border-dashed" : ""} ${selected ? "border-[var(--cv-primary)] ring-2 ring-[var(--cv-primary)]" : "border-slate-200 hover:border-[var(--cv-primary)]/50"}`}
    >
      <span className="flex h-[76px] items-center justify-center sm:h-[88px]">{media}</span>
      <span className={`flex flex-1 items-center justify-center px-2 py-2.5 text-[13px] font-medium leading-snug sm:text-sm ${selected ? "bg-[var(--cv-primary)] text-white" : "bg-[var(--cv-primary-light,#eef4ff)] text-[var(--cv-primary)]"}`}>
        <span className="line-clamp-2">{title}</span>
      </span>
      {selected && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--cv-primary)] text-white">
          <Check size={12} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
const CARD_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4";

function Tiles({ options, value, onPick, cols = "sm:grid-cols-2" }) {
  const t = useT();
  return (
    <div className={`grid gap-3 ${cols}`}>
      {options.map((o) => <Tile key={o.key} selected={value === o.key} onClick={() => onPick(o.key)} title={t(o.label)} />)}
    </div>
  );
}

const IconBox = ({ icon: Icon, tone = "bg-[var(--cv-primary-light,#eef4ff)] text-[var(--cv-primary)]" }) => (
  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={22} aria-hidden="true" /></span>
);

function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="relative mx-auto mb-5 block max-w-md">
      <span className="sr-only">{placeholder}</span>
      <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-full border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm shadow-sm outline-none focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary)]/15" />
    </label>
  );
}

function Field({ label, error, children, className = "" }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-semibold text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{error}</span>}
    </label>
  );
}
const input = (bad) => `w-full rounded-xl border bg-white px-3.5 py-3 text-sm outline-none transition focus:ring-2 ${bad ? "border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-[var(--cv-primary)] focus:ring-[var(--cv-primary)]/15"}`;

function Loading() {
  return <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[60px] animate-pulse rounded-2xl bg-slate-100" />)}</div>;
}

const primaryBtn = "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--cv-primary)] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50";

export default function SuggestWizard() {
  const t = useT();
  const [{ answers: a, step, requestId }, setState, ready] = useStoredState();
  const [errors, setErrors] = useState({});
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const verifying = useRef(false);
  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const options = useApiQuery(["suggest", "options"], suggestService.options, { staleTime: 5 * 60 * 1000 });
  const degrees = options.data?.degrees || [];
  const q = options.data?.questions || {};
  const channel = options.data?.otpChannel || "email";
  const degree = degrees.find((d) => d.key === a.degree);
  const course = degree?.courses.find((c) => c.slug === a.course);
  const working = a.working === "yes";
  const isUG = a.degree === "ug" || a.degree === "certificate" || a.degree === "diploma";

  const specs = useApiQuery(["suggest", "specs", a.course], () => catalogService.specializations({ course: a.course, limit: 100 }).then((r) => r.data || []), { enabled: !!a.course, staleTime: 5 * 60 * 1000 });
  const states = useApiQuery(["signup", "states"], () => contentService.states().then((r) => asArray(r, "states", "data")), { staleTime: HOUR, enabled: step === "details" });
  const districts = useApiQuery(["signup", "districts", a.state], () => contentService.districts(a.state).then((r) => asArray(r, "districts", "data")), { staleTime: HOUR, enabled: step === "details" && !!a.state });
  const otp = useOtp({ channel: channel === "sms" ? "sms" : "email", purpose: "lead" });
  const otpTarget = channel === "sms" ? a.mobile : a.email;

  // Suggestions already made in this browser: show them again after a refresh.
  const [savedCode, setSavedCode] = useState(null);
  useEffect(() => {
    setSavedCode(localStorage.getItem(RESULT));
  }, []);
  const saved = useApiQuery(["suggest", "result", savedCode], () => suggestService.result(savedCode), { enabled: ready && !!savedCode && !result, retry: false });
  const shown = result || saved.data;
  useEffect(() => {
    if (saved.isError) {
      localStorage.removeItem(RESULT);
      setSavedCode(null);
    }
  }, [saved.isError]);

  const flow = useMemo(() => {
    const s = ["degree", "course", "specialization", "working", "budget", "salary", "score"];
    if (working) s.push("experience");
    s.push("details", "otp");
    return s;
  }, [working]);
  const index = Math.max(0, flow.indexOf(step));

  const set = (changes) => setState((p) => ({ ...p, answers: { ...p.answers, ...changes } }));
  const go = (to) => {
    setErrors({});
    setQuery("");
    setState((p) => ({ ...p, step: to }));
    toTop();
  };

  const check = () => {
    const e = {};
    const need = (k, msg) => { if (!a[k]) e[k] = t(msg); };
    if (step === "salary") {
      if (working) need("currentSalary", "Please choose your current salary");
      need("targetSalary", working ? "Please choose your target salary" : "Please choose your expected salary");
    }
    if (step === "details") {
      if (a.name.trim().length < 2) e.name = t("Please enter your full name");
      if (!MOBILE.test(a.mobile)) e.mobile = t("Enter a valid 10-digit mobile number");
      if (!EMAIL.test(a.email.trim())) e.email = t("Please enter a valid email");
      need("state", "Please choose your state");
      need("city", "Please choose your city");
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const next = async () => {
    if (!check()) return;
    if (step === "details") {
      if (!requestId) setState((p) => ({ ...p, requestId: newRequestId() }));
      otp.reset();
      setOtpCode("");
      if (await otp.send(otpTarget)) go("otp");
      return;
    }
    go(flow[index + 1]);
  };
  const back = () => go(flow[Math.max(0, index - 1)]);
  // Choosing an answer moves to the next question by itself.
  const pickAndNext = (changes) => {
    set(changes);
    setErrors({});
    setTimeout(() => {
      setState((p) => ({ ...p, step: flow[flow.indexOf(p.step) + 1] || p.step }));
      setQuery("");
      toTop();
    }, 220);
  };

  const submit = async (token) => {
    setSubmitting(true);
    try {
      const res = await suggestService.submit({
        requestId: requestId || newRequestId(),
        course: a.course,
        specialization: a.specialization || "",
        working: a.working,
        budget: a.budget,
        currentSalary: working ? a.currentSalary : undefined,
        targetSalary: a.targetSalary,
        score: a.score,
        experience: working ? a.experience : undefined,
        name: a.name.trim(),
        mobile: a.mobile,
        email: a.email.trim().toLowerCase(),
        state: a.state,
        city: a.city,
        verificationToken: token,
        source: getAuthSource(),
      });
      localStorage.setItem(RESULT, res.code);
      localStorage.removeItem(STORE);
      trackEvent("custom", { name: "suggest_submitted", course: a.course });
      setResult(res);
      setState({ answers: EMPTY, step: "degree", requestId: "" });
      toTop();
    } catch (err) {
      const msg = getErrorMessage(err);
      setErrors({ otp: msg });
      if (err?.response?.data?.code === "OTP_REQUIRED" || /otp/i.test(msg)) otp.reset();
    } finally {
      setSubmitting(false);
    }
  };

  const verify = async (code = otpCode) => {
    if (verifying.current || submitting || code.length !== 6) return;
    verifying.current = true;
    setErrors({});
    try {
      const res = await otp.verify(otpTarget, code);
      if (res?.verificationToken) await submit(res.verificationToken);
      else setErrors({ otp: t("That code is not right. Please check and try again.") });
    } finally {
      verifying.current = false;
    }
  };

  const restart = () => {
    localStorage.removeItem(RESULT);
    localStorage.removeItem(STORE);
    setSavedCode(null);
    setResult(null);
    setState({ answers: EMPTY, step: "degree", requestId: "" });
  };

  if (shown) return <Results data={shown} onRestart={restart} />;
  if (!ready || (savedCode && saved.isLoading)) return <Page><div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="animate-spin text-[var(--cv-primary)]" /></div></Page>;

  const filter = (list) => {
    const s = query.trim().toLowerCase();
    return s ? list.filter((x) => x.name.toLowerCase().includes(s)) : list;
  };
  const err = (k) => errors[k] && <p className="mt-3 text-center text-sm font-medium text-red-600" role="alert">{errors[k]}</p>;

  // Answers so far, shown as chips; tap one to change it.
  const specName = a.specialization === "" ? t("Help me decide") : (specs.data || []).find((s) => s.slug === a.specialization)?.name;
  const chips = [
    ["degree", degree && t(degree.label)],
    ["course", course?.name],
    ["specialization", specName],
    ["working", a.working && (working ? t("Working") : t("Not working"))],
    ["budget", t(labelOf(q.budgets, a.budget))],
    ["salary", t(labelOf(working ? q.targetSalaries : q.expectedSalaries, a.targetSalary))],
    ["score", t(labelOf(q.scores, a.score))],
    ["experience", working && t(labelOf(q.experience, a.experience))],
  ].filter(([k, v]) => v && flow.indexOf(k) > -1 && flow.indexOf(k) < index);

  const questions = {
    degree: {
      title: "What do you want to study?",
      body: options.isLoading ? <Loading /> : options.isError ? <p className="text-center text-sm text-red-600">{t("Could not load right now. Please refresh the page.")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {degrees.map((d) => (
            <Tile
              key={d.key}
              selected={a.degree === d.key}
              onClick={() => pickAndNext({ degree: d.key, ...(a.degree !== d.key && { course: "", specialization: null }) })}
              media={<IconBox icon={GraduationCap} />}
              title={t(d.label)}
              sub={d.hint ? t(d.hint) : undefined}
            />
          ))}
        </div>
      ),
    },
    course: {
      title: "Which course are you interested in?",
      body: (
        <>
          {(degree?.courses.length || 0) > 6 && <SearchBox value={query} onChange={setQuery} placeholder={t("Search courses")} />}
          <div className={CARD_GRID}>
            {filter(degree?.courses || []).map((c) => (
              <IconCard
                key={c.slug}
                selected={a.course === c.slug}
                onClick={() => pickAndNext({ course: c.slug, ...(a.course !== c.slug && { specialization: null }) })}
                media={<Logo src={c.logo} alt="" icon={GraduationCap} size={48} />}
                title={c.name}
              />
            ))}
          </div>
          {degree && !filter(degree.courses).length && <p className="text-center text-sm text-slate-500">{t("No course matches your search.")}</p>}
        </>
      ),
    },
    specialization: {
      title: "Which specialization do you prefer?",
      body: specs.isLoading ? <Loading /> : (
        <>
          {(specs.data?.length || 0) > 6 && <SearchBox value={query} onChange={setQuery} placeholder={t("Search specializations")} />}
          <div className={CARD_GRID}>
            <IconCard
              dashed
              selected={a.specialization === ""}
              onClick={() => pickAndNext({ specialization: "" })}
              media={<IconBox icon={HeartHandshake} tone="bg-amber-50 text-amber-600" />}
              title={t("Help me decide")}
            />
            {filter(specs.data || []).map((s) => (
              <IconCard
                key={s.slug}
                selected={a.specialization === s.slug}
                onClick={() => pickAndNext({ specialization: s.slug })}
                media={<Logo src={s.image || course?.logo} alt="" icon={Sparkles} size={48} />}
                title={s.name}
              />
            ))}
          </div>
        </>
      ),
    },
    working: {
      title: "Are you currently working?",
      body: (
        <div className="mx-auto grid max-w-xl gap-3 sm:grid-cols-2">
          {[["yes", "Yes, I am working", Briefcase], ["no", "No, I am not working", GraduationCap]].map(([k, l, icon]) => (
            <Tile
              key={k}
              selected={a.working === k}
              onClick={() => pickAndNext({ working: k, ...(k === "no" && { currentSalary: "", experience: "" }), ...(a.working && a.working !== k && { targetSalary: "" }) })}
              media={<IconBox icon={icon} />}
              title={t(l)}
            />
          ))}
        </div>
      ),
    },
    budget: { title: "What is your total budget for the course?", body: <Tiles options={q.budgets || []} value={a.budget} onPick={(k) => pickAndNext({ budget: k })} /> },
    salary: working
      ? {
          title: "Tell us about your salary",
          body: (
            <div className="space-y-7">
              <div>
                <h3 className="mb-3 text-center text-sm font-bold uppercase tracking-wide text-slate-500">{t("Current monthly salary")}</h3>
                <Tiles options={q.currentSalaries || []} value={a.currentSalary} onPick={(k) => set({ currentSalary: k })} />
                {err("currentSalary")}
              </div>
              <div>
                <h3 className="mb-3 text-center text-sm font-bold uppercase tracking-wide text-slate-500">{t("Target monthly salary")}</h3>
                <Tiles options={q.targetSalaries || []} value={a.targetSalary} onPick={(k) => set({ targetSalary: k })} />
                {err("targetSalary")}
              </div>
              <div className="flex justify-center">
                <button type="button" onClick={next} className={primaryBtn}>{t("Next")} <ArrowRight size={16} aria-hidden="true" /></button>
              </div>
            </div>
          ),
        }
      : { title: "What salary do you expect after the course?", body: <Tiles options={q.expectedSalaries || []} value={a.targetSalary} onPick={(k) => pickAndNext({ targetSalary: k })} /> },
    score: { title: isUG ? "What was your percentage in 12th?" : "What was your percentage in graduation?", body: <Tiles options={q.scores || []} value={a.score} onPick={(k) => pickAndNext({ score: k })} /> },
    experience: { title: "How much work experience do you have?", body: <Tiles options={q.experience || []} value={a.experience} onPick={(k) => pickAndNext({ experience: k })} /> },
    details: {
      title: "Last step — where should we send your suggestions?",
      body: (
        <form
          className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Full name")} error={errors.name} className="sm:col-span-2">
              <input value={a.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" maxLength={100} className={input(errors.name)} />
            </Field>
            <Field label={t("Mobile number")} error={errors.mobile}>
              <div className={`flex overflow-hidden rounded-xl border bg-white ${errors.mobile ? "border-red-400" : "border-slate-200"} focus-within:border-[var(--cv-primary)]`}>
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">+91</span>
                <input value={a.mobile} onChange={(e) => set({ mobile: e.target.value.replace(/\D/g, "").slice(-10) })} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210" className="w-full px-3 py-3 text-sm outline-none" />
              </div>
            </Field>
            <Field label={t("Email")} error={errors.email}>
              <input value={a.email} onChange={(e) => set({ email: e.target.value })} type="email" autoComplete="email" maxLength={150} className={input(errors.email)} />
            </Field>
            <Field label={t("State")} error={errors.state}>
              <select value={a.state} onChange={(e) => set({ state: e.target.value, city: "" })} className={input(errors.state)}>
                <option value="">{states.isLoading ? t("Loading…") : t("Select state")}</option>
                {names(states.data || []).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label={t("City")} error={errors.city}>
              <select value={a.city} onChange={(e) => set({ city: e.target.value })} disabled={!a.state} className={`${input(errors.city)} disabled:bg-slate-50`}>
                <option value="">{!a.state ? t("Select state first") : districts.isLoading ? t("Loading…") : t("Select city")}</option>
                {names(districts.data || []).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
          </div>
          <button type="submit" disabled={otp.status === "sending"} className={`${primaryBtn} mt-6 w-full`}>
            {otp.status === "sending" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
            {t("Get OTP & see universities")}
          </button>
          <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs text-slate-500"><Lock size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> {t("By continuing you agree to be contacted by CareerVidya about admissions. We never share your details.")}</p>
        </form>
      ),
    },
    otp: {
      title: "Enter the verification code",
      body: (
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-7">
          <p className="mb-4 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Mail size={16} aria-hidden="true" />
            {t("We sent a 6-digit code to {to}", { to: channel === "sms" ? `+91 ${a.mobile.slice(0, 2)}••••••${a.mobile.slice(-2)}` : maskEmail(a.email) })}
          </p>
          <label className="sr-only" htmlFor="suggest-otp">{t("Verification code")}</label>
          <input
            id="suggest-otp"
            value={otpCode}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setOtpCode(v);
              if (v.length === 6) verify(v);
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="••••••"
            disabled={otp.status === "verifying" || submitting}
            className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-center font-mono text-2xl tracking-[0.6em] outline-none focus:border-[var(--cv-primary)] disabled:bg-slate-50"
          />
          {(errors.otp || otp.error) && <p className="mt-3 text-sm font-medium text-red-600" role="alert">{errors.otp || otp.error}</p>}
          <button type="button" onClick={() => verify()} disabled={otp.status === "verifying" || submitting || otpCode.length !== 6} className={`${primaryBtn} mt-5 w-full`}>
            {otp.status === "verifying" || submitting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
            {submitting ? t("Finding universities…") : t("Verify & see universities")}
          </button>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <button type="button" onClick={() => go("details")} className="font-semibold text-slate-600 hover:underline">{t("Change details")}</button>
            {otp.cooldown > 0 ? (
              <span className="text-slate-500">{t("Resend code in {n}s", { n: otp.cooldown })}</span>
            ) : (
              <button type="button" disabled={!otp.canResend} onClick={() => { setOtpCode(""); setErrors({}); otp.send(otpTarget); }} className="font-semibold text-[var(--cv-primary)] hover:underline disabled:opacity-50">{t("Resend code")}</button>
            )}
          </div>
        </div>
      ),
    },
  };
  const current = questions[step] || questions.degree;
  const hint = HINTS[step] || HINTS.degree;
  const HintIcon = hint.icon;
  // 0% on the first question; the founder's photo moves along the bar as answers come in.
  const pct = Math.round((index / flow.length) * 100);

  return (
    <Page>
      <h1 className="sr-only">{t("Suggest me a university")}</h1>
      <div className="mb-1 flex min-h-8 items-center">
        {index > 0 && (
          <button type="button" onClick={back} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-slate-600 hover:bg-white hover:text-slate-900">
            <ArrowLeft size={16} aria-hidden="true" /> {t("Back")}
          </button>
        )}
      </div>
      <FounderProgress pct={pct} index={index} total={flow.length} />
      <p className="mb-6 mt-3 text-center text-[17px] leading-snug text-slate-800 sm:text-xl">
        {t("Hey! I'm Abhimanyu Singh Chouhan,")} <b className="font-bold text-slate-900">{t("Founder of")}</b> <b className="font-bold text-[var(--cv-primary)]">CareerVidya</b>
      </p>

      {chips.length > 0 && (
        <ul className="mb-6 flex flex-wrap justify-center gap-2" aria-label={t("Your answers")}>
          {chips.map(([k, v]) => (
            <li key={k}>
              <button type="button" onClick={() => go(k)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]" title={t("Change")}>
                {v} <Pencil size={11} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <section aria-live="polite">
        {step !== "degree" && <p className="mb-1 text-center text-xs font-semibold uppercase tracking-wider text-[var(--cv-primary)]">{t("Question {n} of {total}", { n: index + 1, total: flow.length })}</p>}
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-[28px]">{t(current.title)}</h2>
        <p className="mx-auto mb-6 mt-2 flex max-w-xl items-start justify-center gap-1.5 text-center text-sm text-slate-500">
          <HintIcon size={15} className="mt-0.5 shrink-0 text-[var(--cv-primary)]" aria-hidden="true" /> {t(hint.text)}
        </p>
        {current.body}
        {step === "degree" && (
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] font-medium text-slate-600">
            {["Only UGC-approved universities", "Matched to your budget & marks", "Free expert counselling"].map((x) => (
              <li key={x} className="inline-flex items-center gap-1.5"><BadgeCheck size={15} className="text-emerald-600" aria-hidden="true" /> {t(x)}</li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}

/** Progress bar with the founder's photo riding on it (moves as the student answers). */
function FounderProgress({ pct, index, total }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3 py-8 sm:py-9">
      <div
        className="relative mx-7 h-1.5 flex-1 rounded-full bg-slate-200 sm:mx-9"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index}
        aria-label={t("Progress")}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-[var(--cv-primary)] to-[var(--cv-accent,#f97316)] transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        <span
          className="absolute top-1/2 block h-14 w-14 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-[var(--cv-primary-light)] shadow-md ring-4 ring-white transition-[left] duration-700 ease-out sm:h-[72px] sm:w-[72px]"
          style={{ left: `${pct}%` }}
        >
          <Image src="/images/founder-avatar.webp" alt={t("Abhimanyu Singh Chouhan, Founder of CareerVidya")} width={144} height={144} priority className="h-full w-full object-cover" />
        </span>
      </div>
      <span className="w-9 shrink-0 text-right text-xs font-bold text-[var(--cv-primary)]">{pct}%</span>
    </div>
  );
}

/** Light themed background; content kept narrow so it reads like a conversation, not a form. */
function Page({ children, wide = false }) {
  return (
    <main className="min-h-[70vh] bg-gradient-to-b from-[var(--cv-primary-light,#eef4ff)] via-white to-white">
      <div className={`mx-auto w-full px-4 py-8 sm:py-12 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>{children}</div>
    </main>
  );
}

function Results({ data, onRestart }) {
  const t = useT();
  const recs = data.recommendations || [];
  const within = recs.filter((r) => r.withinBudget).length;
  return (
    <Page wide>
      <header className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"><BadgeCheck size={14} aria-hidden="true" /> {t("Request ID")}: {data.code}</span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {data.name ? t("{name}, here are your best-fit universities", { name: data.name }) : t("Here are your best-fit universities")}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {[data.course?.name, data.specialization?.name, data.budget && t("Budget {b}", { b: t(data.budget) })].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/counselling" className={primaryBtn}>
            <HeartHandshake size={16} aria-hidden="true" /> {t("Talk to a counsellor — free")}
          </Link>
          <button type="button" onClick={onRestart} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <RotateCcw size={16} aria-hidden="true" /> {t("Start again")}
          </button>
        </div>
      </header>

      {recs.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <UserRound size={32} className="mx-auto text-[var(--cv-primary)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">{t("We need a counsellor to check this one")}</h2>
          <p className="mt-2 text-sm text-slate-600">{t("No university lists this course online yet. A counsellor will call you with the best options.")}</p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-center text-sm text-slate-600">
            {within > 0 ? t("{n} universities fit your budget.", { n: within }) : t("No university fits this budget exactly — here are the closest options.")}
            {within > 0 && within < recs.length && ` ${t("A few slightly above it are shown too.")}`}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((u) => (
              <div key={u._id || u.university || u.slug} className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${u.withinBudget ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                    {u.withinBudget ? t("Within your budget") : t("Above your budget")}
                  </span>
                  {u.eligibility && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700" title={u.eligibility}>{t("Check eligibility")}</span>}
                </div>
                <UniversityCard u={u._id ? u : { _id: u.university, name: u.name, slug: u.slug, fees: { amount: u.fee } }} courseSlug={data.course?.slug} />
                {u.eligibility && <p className="text-xs text-red-700">{u.eligibility}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
