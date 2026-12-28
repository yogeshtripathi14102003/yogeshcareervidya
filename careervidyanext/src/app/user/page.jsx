"use client";
// Student home. Data: features/student-dashboard/useStudentOverview.js
import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Award, Copy, GraduationCap, MessageSquare, Share2, UserCheck } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import { Panel, Skeleton } from "@/components/dashboard";
import { SITE } from "@/config/site.js";
import GetAdmissionForm from "@/app/user/component/Getadmissionfrom.jsx";
import { useStudentOverview } from "@/features/student-dashboard/useStudentOverview.js";

const SOCIAL = [
  { href: "https://www.linkedin.com/company/career-vidya/", label: "LinkedIn", icon: FaLinkedin, color: "#0A66C2" },
  { href: "https://x.com/CareerVidya", label: "X", icon: FaXTwitter, color: "#000" },
  { href: "https://www.instagram.com/career_vidya/", label: "Instagram", icon: FaInstagram, color: "#E4405F" },
  { href: "https://www.facebook.com/Career-Vidya", label: "Facebook", icon: FaFacebook, color: "#1877F2" },
  { href: "https://youtube.com/@careervidya02", label: "YouTube", icon: FaYoutube, color: "#FF0000" },
];
const SHARE_URL = `${SITE.url.replace(/\/$/, "")}/explore`;

// Stat tile: caps label, big number, icon in a soft square on the right.
function Stat({ label, value, icon: Icon, loading, children }) {
  const t = useT();
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{t(label)}</p>
          {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-1 text-2xl font-extrabold text-[var(--cv-primary)]">{value}</p>}
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-[var(--cv-accent)]" aria-hidden="true">
          <Icon size={19} />
        </span>
      </div>
      {children}
    </div>
  );
}

export default function StudentHomePage() {
  const t = useT();
  const { user } = useAuth();
  const o = useStudentOverview();
  const [formOpen, setFormOpen] = useState(false);
  useLockBodyScroll(formOpen);

  const firstName = (user?.name || "").split(" ")[0];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      toast.success(t("Link copied"));
    } catch {
      toast.error(t("Could not copy the link"));
    }
  };

  return (
    <div className="space-y-5 rounded-3xl bg-white p-3 shadow-sm sm:p-6">
      <h1 className="sr-only">{t("Hi, {name}", { name: firstName || "Student" })}</h1>

      <div className="grid gap-3 sm:grid-cols-3 md:gap-4">
        <Stat label="Total queries" value={o.questions.total ?? 0} icon={MessageSquare} loading={o.questions.isPending} />
        <Stat label="Profile completion" value={o.completion != null ? `${o.completion}%` : "—"} icon={UserCheck} loading={o.profile.isPending}>
          {o.completion != null && (
            <Link href="/user/profile" className="mt-3 block" aria-label={t("Open profile")}>
              <span className="block h-1.5 rounded-full bg-slate-100">
                <span className="block h-1.5 rounded-full bg-[var(--cv-accent)]" style={{ width: `${o.completion}%` }} />
              </span>
            </Link>
          )}
        </Stat>
        <Stat label="Applied courses" value={o.courses.list.length} icon={Award} loading={o.courses.isPending} />
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-orange-500 to-[var(--cv-accent)] text-white shadow-md" aria-hidden="true">
            <GraduationCap size={20} />
          </span>
          <div>
            <p className="font-bold text-slate-900">{t("Continue Learning")}</p>
            <p className="text-sm text-slate-500">{t("Access your enrolled courses.")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="rounded-lg bg-gradient-to-b from-orange-500 to-[var(--cv-accent)] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:brightness-95"
        >
          {t("Enroll Now")}
        </button>
      </div>

      <section aria-labelledby="share-title" className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-6 text-center sm:px-6">
        <h2 id="share-title" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--cv-primary)]">
          <Share2 size={16} aria-hidden="true" /> {t("Share CareerVidya")}
        </h2>
        <p className="mt-1 text-xs text-slate-500">{t("Follow us and share the link with your friends.")}</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-3">
          {SOCIAL.map(({ href, label, icon: Icon, color }) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
                <Icon size={22} style={{ color }} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <div className="mx-auto mt-4 flex max-w-sm items-center overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-sm">
          <input readOnly value={SHARE_URL} aria-label={t("Link to share")} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-slate-600 outline-none" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 border-l border-slate-200 px-4 py-2.5 font-semibold text-[var(--cv-primary)] hover:bg-slate-50">
            <Copy size={15} aria-hidden="true" /> {t("Copy")}
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="My Courses" query={o.courses} empty={!o.courses.list.length} actions={<Link href="/user/courses" className="text-xs font-semibold text-primary hover:underline">{t("View all")}</Link>}>
          <ul className="divide-y divide-slate-100">
            {o.courses.list.slice(0, 5).map((c, i) => (
              <li key={c._id || i} className="flex items-center justify-between gap-3 py-2.5">
                <span className="truncate text-sm font-medium text-slate-800">{c.courseName || c.name || c.course?.name || "Course"}</span>
                {c.status && <span className="shrink-0 rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-semibold text-primary">{c.status}</span>}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="My recent questions" query={o.questions} empty={!o.questions.list.length} actions={<Link href="/user/qa" className="text-xs font-semibold text-primary hover:underline">{t("View all")}</Link>}>
          <ul className="divide-y divide-slate-100">
            {o.questions.list.map((q) => (
              <li key={q._id} className="py-2.5">
                <Link href={`/user/qa/${q._id}`} className="block truncate text-sm font-medium text-slate-800 hover:text-primary">{q.title}</Link>
                <span className="text-[11px] text-slate-400">{q.status}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {formOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] overflow-y-auto bg-slate-950/50" onMouseDown={(e) => e.target === e.currentTarget && setFormOpen(false)}>
            <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
              <div className="w-full max-w-3xl">
                <GetAdmissionForm closeForm={() => setFormOpen(false)} />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
