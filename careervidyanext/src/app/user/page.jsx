"use client";
// Student home. Data: features/student-dashboard/useStudentOverview.js
import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, GraduationCap, MessageSquare, UserCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import { PageHeader, Panel, StatCard } from "@/components/dashboard";
import Button from "@/components/ui/Button.jsx";
import GetAdmissionForm from "@/app/user/component/Getadmissionfrom.jsx";
import { useStudentOverview } from "@/features/student-dashboard/useStudentOverview.js";

const QUICK_LINKS = [
  { href: "/explore", label: "Explore Courses", icon: BookOpen },
  { href: "/top-universities", label: "Compare Universities", icon: GraduationCap },
  { href: "/why-careervidya/career-finder", label: "Career Finder", icon: Compass },
  { href: "/user/qa", label: "Q&A Panel", icon: MessageSquare },
];

export default function StudentHomePage() {
  const t = useT();
  const { user } = useAuth();
  const o = useStudentOverview();
  const [formOpen, setFormOpen] = useState(false);
  useLockBodyScroll(formOpen);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t("Hi, {name}", { name: firstName || "Student" })} 👋`}
        subtitle={t("Track your admission, courses and questions in one place.")}
        actions={<Button variant="accent" onClick={() => setFormOpen(true)}>{t("Apply for admission")}</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-3 md:gap-4">
        <StatCard icon={UserCheck} label="Profile completion" value={o.completion != null ? `${o.completion}%` : "—"} tone="green" loading={o.profile.isPending} />
        <StatCard icon={BookOpen} label="Applied courses" value={o.courses.list.length} tone="blue" loading={o.courses.isPending} />
        <StatCard icon={MessageSquare} label="My questions" value={o.questions.total} tone="violet" loading={o.questions.isPending} />
      </div>

      {o.completion != null && o.completion < 100 && (
        <div className="cv-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800">{t("Complete your profile for better course suggestions")}</p>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-accent" style={{ width: `${o.completion}%` }} />
            </div>
          </div>
          <Link href="/user/profile" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            {t("Open profile")} <ArrowRight size={15} />
          </Link>
        </div>
      )}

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

      <Panel title="Quick Actions">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="group flex flex-col items-start gap-2 rounded-xl border border-slate-100 p-3 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-light text-primary"><Icon size={17} /></span>
              <span className="text-xs font-semibold text-slate-700 group-hover:text-primary">{t(label)}</span>
            </Link>
          ))}
        </div>
      </Panel>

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
