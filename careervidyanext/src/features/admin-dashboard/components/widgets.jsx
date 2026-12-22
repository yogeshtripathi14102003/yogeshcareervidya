"use client";
// Non-chart widgets for the admin overview.
import Link from "next/link";
import {
  Award, Clock, GraduationCap, Headset, MapPin, Timer, TrendingUp, Trophy, UserCheck, Users, Wifi,
  ClipboardCheck, MessageSquare, PhoneCall, BookOpen, Newspaper, Image as ImageIcon, Calendar, Briefcase,
} from "lucide-react";
import { StatCard } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";

const fmt = (n) => (typeof n === "number" ? n.toLocaleString("en-IN") : n);

/** The 8 headline numbers at the top of the page. */
export function KpiGrid({ live, totalVisits, loading }) {
  const s = live || {};
  const cards = [
    { icon: Wifi, label: "Visitors Online", value: fmt(s.visitorsOnline), tone: "green" },
    { icon: Users, label: "Today's Visitors", value: fmt(s.todayVisitors), tone: "blue", hint: totalVisits != null ? `Total ${fmt(totalVisits)}` : undefined },
    { icon: UserCheck, label: "Today's Leads", value: fmt(s.todayLeads), tone: "sky" },
    { icon: Award, label: "Admissions (Today)", value: fmt(s.admissions), tone: "violet" },
    { icon: Headset, label: "Counsellors Online", value: fmt(s.counselorsOnline), tone: "green" },
    { icon: Clock, label: "Pending Leads", value: fmt(s.pendingLeads), tone: "amber" },
    { icon: Timer, label: "Pending Follow-ups", value: fmt(s.pendingFollowUps), tone: "red" },
    { icon: TrendingUp, label: "Avg Response Time", value: s.avgResponseMinutes != null ? `${s.avgResponseMinutes}m` : "—", tone: "slate" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      {cards.map((c) => <StatCard key={c.label} {...c} loading={loading} />)}
    </div>
  );
}

/** Top counsellor / course / state from the live summary. */
export function Highlights({ live }) {
  const t = useT();
  const rows = [
    { icon: Trophy, label: "Top Counsellor", value: live?.topCounselor?.name, color: "text-amber-500 bg-amber-50" },
    { icon: GraduationCap, label: "Top Course", value: live?.topCourse?.name, color: "text-blue-600 bg-blue-50" },
    { icon: MapPin, label: "Top State", value: live?.topState?.name, color: "text-emerald-600 bg-emerald-50" },
  ];
  return (
    <ul className="space-y-3">
      {rows.map(({ icon: Icon, label, value, color }) => (
        <li key={label} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
          <span className={`grid h-9 w-9 place-items-center rounded-lg ${color}`}><Icon size={17} /></span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">{t(label)}</p>
            <p className="truncate text-sm font-semibold text-slate-800">{value || "—"}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TrafficSources({ sources = [] }) {
  const max = Math.max(1, ...sources.map((s) => s.count));
  return (
    <ul className="space-y-3">
      {sources.slice(0, 6).map((s) => (
        <li key={s.source}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="truncate font-medium capitalize text-slate-600">{s.source || "direct"}</span>
            <span className="font-semibold text-slate-800">{fmt(s.count)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className="h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${(s.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const ACTIONS = [
  { href: "/admin/queries", label: "Get Queries", icon: MessageSquare, tone: "bg-blue-50 text-blue-600" },
  { href: "/admin/apply-admission", label: "Apply Admission", icon: ClipboardCheck, tone: "bg-violet-50 text-violet-600" },
  { href: "/admin/callbacks", label: "Callback", icon: PhoneCall, tone: "bg-emerald-50 text-emerald-600" },
  { href: "/admin/add-course", label: "Add Online Courses", icon: BookOpen, tone: "bg-amber-50 text-amber-600" },
  { href: "/admin/add-blog", label: "Add Blog", icon: Newspaper, tone: "bg-sky-50 text-sky-600" },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon, tone: "bg-rose-50 text-rose-600" },
  { href: "/admin/slots", label: "Slot Management", icon: Calendar, tone: "bg-indigo-50 text-indigo-600" },
  { href: "/admin/jobs", label: "Job Posts", icon: Briefcase, tone: "bg-teal-50 text-teal-600" },
];

/** Shortcut tiles; only shows links the user can open (pass the allowed hrefs). */
export function QuickActions({ allowed }) {
  const t = useT();
  const items = allowed ? ACTIONS.filter((a) => allowed.has(a.href)) : ACTIONS;
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {items.map(({ href, label, icon: Icon, tone }) => (
        <Link key={href} href={href} className="group flex flex-col items-start gap-2 rounded-xl border border-slate-100 p-3 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
          <span className={`grid h-9 w-9 place-items-center rounded-lg ${tone}`}><Icon size={17} /></span>
          <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-700">{t(label)}</span>
        </Link>
      ))}
    </div>
  );
}
