"use client";
// "My Performance": date-filtered metrics, today's call queue and working hours.
import { useState } from "react";
import {
  AlertTriangle, Award, CalendarCheck, CheckCircle2, Clock, Hourglass,
  Phone, PhoneCall, Timer, TrendingUp, UserPlus, XCircle,
} from "lucide-react";
import { PageHeader, Panel, StatCard } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { useMyPerformance } from "@/features/counsellor-dashboard";

const IST = { timeZone: "Asia/Kolkata" };
const fmtTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { ...IST, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }) : "—";
const input = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-primary";

export default function MyPerformancePage() {
  const t = useT();
  const [draft, setDraft] = useState({ fromDate: "", toDate: "" });
  const [range, setRange] = useState(draft);
  const { metrics, hours, data } = useMyPerformance(range);
  const d = data || {};
  const loading = metrics.isPending;
  const pending = (d.pendingCalls || 0) + (d.overdueCalls || 0) + (d.freshUncontacted || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Performance"
        subtitle={new Date().toLocaleDateString("en-IN", { ...IST, day: "numeric", month: "short", year: "numeric" })}
        actions={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setRange(draft);
            }}
          >
            <input type="date" value={draft.fromDate} onChange={(e) => setDraft((r) => ({ ...r, fromDate: e.target.value }))} className={input} aria-label={t("From")} />
            <span className="text-slate-400">{t("to")}</span>
            <input type="date" value={draft.toDate} onChange={(e) => setDraft((r) => ({ ...r, toDate: e.target.value }))} className={input} aria-label={t("To")} />
            <button className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark">{t("Apply")}</button>
          </form>
        }
      />

      <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
        <span>{t("Last login")}: {fmtTime(d.loginTime)}</span>
        <span>{t("Last logout")}: {fmtTime(d.logoutTime)}</span>
      </p>

      <Panel
        title="Action required"
        subtitle="Always shows your full pending pool, whatever the date filter."
        query={metrics}
        actions={pending > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">{pending}</span>}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <StatCard icon={CalendarCheck} tone="amber" label="Pending calls" value={d.pendingCalls || 0} hint={t("Follow-up due")} />
          <StatCard icon={AlertTriangle} tone="red" label="Overdue calls" value={d.overdueCalls || 0} hint={t("Follow-up date passed")} />
          <StatCard icon={UserPlus} tone="sky" label="Fresh / uncontacted" value={d.freshUncontacted || 0} hint={t("No follow-up logged yet")} />
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        <StatCard icon={Clock} label="Working hours" value={`${d.workingHours ?? 0}h`} loading={loading} />
        <StatCard icon={Hourglass} tone="slate" label="Idle time" value={`${d.idleMinutes ?? 0} min`} loading={loading} />
        <StatCard icon={Phone} label="Total leads" value={d.totalLeads ?? 0} loading={loading} />
        <StatCard icon={PhoneCall} tone="sky" label="Calls done" value={d.callsDone ?? 0} loading={loading} />
        <StatCard icon={Timer} tone="violet" label="Follow-ups logged" value={d.followUps ?? 0} loading={loading} />
        <StatCard icon={Award} tone="green" label="Admissions" value={d.admissions ?? 0} loading={loading} />
        <StatCard icon={XCircle} tone="red" label="Lost leads" value={d.lostLeads ?? 0} loading={loading} />
        <StatCard icon={TrendingUp} tone="green" label="Conversion rate" value={`${d.conversionRate ?? 0}%`} loading={loading} />
        <StatCard icon={CheckCircle2} tone="slate" label="Avg response" value={d.avgResponseMinutes != null ? `${d.avgResponseMinutes} min` : "—"} loading={loading} />
        <StatCard icon={CheckCircle2} tone="slate" label="Avg resolution" value={d.avgResolutionHours != null ? `${d.avgResolutionHours} h` : "—"} loading={loading} />
      </div>

      <Panel title="Working hours (IST)" query={hours}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Today", hours.data?.today],
            ["This week", hours.data?.thisWeek],
            ["This month", hours.data?.thisMonth],
            ["All time", hours.data?.allTime],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-primary">{value ?? 0}h</p>
              <p className="text-xs text-slate-500">{t(label)}</p>
            </div>
          ))}
        </div>
      </Panel>

      <p className="text-xs text-slate-400">{t("\"Calls done\" counts leads with at least one follow-up logged.")}</p>
    </div>
  );
}
