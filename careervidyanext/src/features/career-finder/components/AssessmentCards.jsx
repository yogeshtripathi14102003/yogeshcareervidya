"use client";
// Career Finder test cards. The tests come from the admin (Admin → Career tests).
// Logged in: "Start Now" opens the test. Not logged in: log in / sign up first,
// then the test opens. Until the admin has published a test, the old cards show
// and "Start Now" asks the visitor to sign up, as before.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Clock, FileText, ListChecks } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { assessmentService } from "@/services";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";

const THEME = {
  blue: "bg-primary-light border-primary/10 text-primary",
  orange: "bg-accent-light border-accent/10 text-accent-dark",
  white: "bg-white border-neutral-border text-neutral-dark",
};

export const testHref = (slug) => `/why-careervidya/career-finder/${slug}`;
export const reportHref = (id) => `/why-careervidya/career-finder/report/${id}`;

export default function AssessmentCards({ fallback = [] }) {
  const t = useT();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { openAuth } = useAuthDialog();
  const q = useApiQuery(["assessments", "public"], assessmentService.list, { staleTime: 60_000 });
  const tests = q.data || [];

  // No test published for this card yet (or the tests could not load).
  const notReady = () =>
    toast.info(t("This test is being prepared and will be live soon."), {
      description: t("Meanwhile, our counsellors can guide you for free."),
      action: { label: t("Talk to a counsellor"), onClick: () => router.push("/contact-us") },
    });

  const start = (slug) => {
    if (!slug) return isAuthenticated ? notReady() : openAuth({ onSuccess: notReady });
    if (isAuthenticated) return router.push(testHref(slug));
    openAuth({ mode: "login", onSuccess: () => router.push(testHref(slug)) });
  };

  const cards = tests.length
    ? tests.map((a, i) => ({ id: a._id, n: i + 1, title: a.title, desc: a.description, theme: THEME[a.theme] || THEME.blue, slug: a.slug, questions: a.questionCount, minutes: a.durationMin }))
    : q.isPending
      ? []
      : fallback.map((f) => ({ id: f.id, n: f.id, title: f.title, desc: f.desc, theme: f.bgColor }));

  return (
    <div className="space-y-10">
      {q.isPending && !tests.length ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[240px] animate-pulse rounded-2xl border border-neutral-border bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.id} className={`flex min-h-[240px] flex-col justify-between rounded-2xl border p-6 transition-all hover:shadow-md ${c.theme}`}>
              <div className="space-y-4">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-primary shadow-sm">{c.n}</div>
                <h3 className="text-lg font-extrabold tracking-tight">{c.title}</h3>
                <p className="text-xs leading-relaxed opacity-80 sm:text-sm">{c.desc}</p>
                {c.slug && (
                  <div className="flex flex-wrap gap-3 text-[11px] font-semibold opacity-80">
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="h-3.5 w-3.5" /> {c.questions} {t("questions")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {c.minutes} {t("min")}
                    </span>
                  </div>
                )}
              </div>
              <div className="pt-6">
                <button type="button" onClick={() => start(c.slug)} className="cv-btn-cta group inline-flex cursor-pointer items-center gap-1 rounded-lg px-4 py-2 text-xs shadow-sm">
                  {t("Start Now")}
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isAuthenticated && <MyReports />}
    </div>
  );
}

function MyReports() {
  const t = useT();
  const q = useApiQuery(["assessments", "my-reports"], assessmentService.myReports);
  const list = q.data || [];
  if (!list.length) return null;
  return (
    <div className="rounded-2xl border border-neutral-border bg-white p-5 sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 text-base font-extrabold text-neutral-dark">
        <FileText className="h-4 w-4 text-primary" /> {t("Your test reports")}
      </h3>
      <ul className="divide-y divide-neutral-border">
        {list.slice(0, 6).map((r) => (
          <li key={r._id}>
            <Link href={reportHref(r._id)} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:text-primary">
              <span className="min-w-0">
                <span className="block font-semibold text-neutral-dark">{r.assessment?.title}</span>
                <span className="text-xs text-neutral-mid">
                  {t("Best match")}: <strong style={{ color: r.top?.color }}>{r.top?.name}</strong> · {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                {t("View report")} <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
