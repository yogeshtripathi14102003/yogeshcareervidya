"use client";
// Counsellor landing page (inside the shared DashboardShell from layout.js).
import Link from "next/link";
import { BadgeCheck, BarChart3, Lock, Mail, Phone, User, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/dashboard";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";

const SHORTCUTS = [
  { href: "/counsellor-dashboard/report", label: "Dashboard", icon: BarChart3 },
  { href: "/counsellor-dashboard/lead", label: "Leads", icon: Users },
  { href: "/counsellor-dashboard/profile", label: "Profile", icon: User },
];

export default function CounsellorHomePage() {
  const t = useT();
  const { user } = useAuth();
  if (!user) return null;

  const active = user.status?.toLowerCase() === "active";

  return (
    <div className="space-y-5">
      <PageHeader title={`${t("Hello")} ${user.name}!`} subtitle={active ? "Welcome to your dashboard." : undefined} />

      {!active && (
        <div className="flex items-start gap-3 rounded-xl border-l-4 border-danger bg-rose-50 p-4">
          <Lock className="mt-0.5 shrink-0 text-danger" size={20} />
          <div>
            <p className="font-bold text-rose-800">{t("Account access restricted")}</p>
            <p className="text-sm text-rose-700">
              {t("Your account status is")} <strong>{user.status || "Inactive"}</strong>.{" "}
              {t("Please contact your administrator to activate your account.")}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={User} label="Name" value={user.name} />
        <StatCard icon={Mail} tone="sky" label="Email" value={user.email} />
        <StatCard icon={Phone} tone="violet" label="Phone" value={user.phone || "—"} />
        <StatCard icon={BadgeCheck} tone={active ? "green" : "red"} label="Status" value={user.status || "Inactive"} />
      </div>

      {active && (
        <div className="grid gap-3 sm:grid-cols-3">
          {SHORTCUTS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="cv-card flex items-center gap-3 p-4 font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:text-primary">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-light text-primary">
                <Icon size={18} />
              </span>
              {t(label)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
