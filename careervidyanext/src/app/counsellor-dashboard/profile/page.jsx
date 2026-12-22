"use client";
// Counsellor profile (read-only; admins edit counsellor details).
import { Briefcase, CalendarDays, CreditCard, Hash, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { PageHeader, Panel, Skeleton, StatCard } from "@/components/dashboard";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";

const date = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "—");
/** Show only the last 4 characters of an ID number. */
const mask = (v) => (v ? `•••• ${String(v).slice(-4)}` : "—");

export default function CounsellorProfilePage() {
  const t = useT();
  const { user } = useAuth();
  if (!user) return <Skeleton className="h-64 w-full" />;

  const active = (user.status || "Active").toLowerCase() === "active";

  return (
    <div className="space-y-5">
      <PageHeader title="Profile" />

      <section className="cv-card flex flex-col items-center gap-5 p-5 md:flex-row">
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[image:var(--cv-grad-navy)] text-3xl font-black text-white shadow-lg">
          {user.name?.charAt(0).toUpperCase()}
        </span>
        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-col items-center gap-2 md:flex-row">
            <h2 className="text-2xl font-black text-slate-800">{user.name}</h2>
            <span className={`rounded-md border px-2.5 py-0.5 text-[10px] font-black uppercase ${active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
              {user.status || "Active"}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2 text-[11px] font-bold md:justify-start">
            <span className="flex items-center gap-1 rounded bg-primary-light px-2 py-0.5 text-primary">
              <Briefcase size={12} /> ID: {user.userid || "—"}
            </span>
            <span className="flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-600">
              <Mail size={12} /> {user.email}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Panel title="General info">
            <div className="grid gap-3 md:grid-cols-2">
              <StatCard icon={Mail} tone="sky" label="Email" value={user.email || "—"} />
              <StatCard icon={Phone} label="Phone" value={user.phone || "—"} />
              <div className="md:col-span-2">
                <StatCard icon={MapPin} tone="red" label="Address" value={user.address || "—"} />
              </div>
            </div>
          </Panel>
          <Panel title="Timeline">
            <div className="grid gap-3 md:grid-cols-2">
              <StatCard icon={CalendarDays} tone="violet" label="Birth date" value={date(user.dob)} />
              <StatCard icon={Briefcase} tone="green" label="Joining date" value={date(user.doj)} />
            </div>
          </Panel>
        </div>

        <Panel title="Documents">
          <div className="space-y-3">
            <StatCard icon={CreditCard} tone="amber" label="PAN" value={mask(user.pan)} />
            <StatCard icon={Hash} tone="sky" label="Aadhaar" value={mask(user.aadhar)} />
            <p className="flex items-center gap-2 rounded-xl bg-slate-800 p-3 text-xs !text-white">
              <ShieldCheck size={16} className="text-emerald-400" /> {t("ID numbers are partly hidden for your privacy.")}
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
