"use client";
// Admin overview. Data: features/admin-dashboard/useAdminOverview.js
// Widgets: features/admin-dashboard/components/. This file only arranges them.
import { useMemo } from "react";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { PageHeader, Panel } from "@/components/dashboard";
import { ADMIN_NAV, filterNav } from "@/config/dashboardNavigation.js";
import { useAdminOverview } from "@/features/admin-dashboard/useAdminOverview.js";
import { DonutChart, MonthlyChart, VisitorTrendChart } from "@/features/admin-dashboard/components/charts.jsx";
import { Highlights, KpiGrid, QuickActions, TrafficSources } from "@/features/admin-dashboard/components/widgets.jsx";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function AdminOverviewPage() {
  const t = useT();
  const { user, role, permissions } = useAuth();
  const o = useAdminOverview();

  // Quick-action tiles only for pages this user can open.
  const allowed = useMemo(() => {
    const hrefs = new Set();
    filterNav(ADMIN_NAV, { role, permissions }).forEach((i) => (i.children || [i]).forEach((c) => hrefs.add(c.href)));
    return hrefs;
  }, [role, permissions]);

  const firstName = (user?.name || "").split(" ")[0];
  const updated = o.updatedAt ? new Date(o.updatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t(greeting())}${firstName ? `, ${firstName}` : ""} 👋`}
        subtitle={t("Here's what's happening across CareerVidya today.")}
        actions={
          <>
            {updated && <span className="text-xs text-slate-400">{t("Last updated {time}", { time: updated })}</span>}
            <button
              type="button"
              onClick={o.refetchAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw size={14} className={o.isFetching ? "animate-spin" : ""} /> {t("Refresh")}
            </button>
          </>
        }
      />

      {!o.live.isError && <KpiGrid live={o.live.data} totalVisits={o.totalVisits.data} loading={o.live.isPending} />}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Visitors — last 14 days" query={o.visitors} className="xl:col-span-2">
          <VisitorTrendChart data={o.visitors.trend} />
        </Panel>
        <Panel title="Highlights" subtitle="Today" query={o.live}>
          <Highlights live={o.live.data} />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Students & queries" subtitle={String(new Date().getFullYear())} query={o.monthly} className="xl:col-span-2">
          <MonthlyChart data={o.monthly.data} />
        </Panel>
        <Panel title="Job applications" query={o.applications} empty={o.applications.stats.total === 0}>
          <DonutChart data={o.applications.stats.breakdown} total={o.applications.stats.total} centerLabel="Applications" />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Quick Actions" className="xl:col-span-2" empty={allowed.size === 0}>
          <QuickActions allowed={allowed} />
        </Panel>
        <Panel title="Today's traffic sources" query={o.live} empty={!o.live.data?.trafficSources?.length}>
          <TrafficSources sources={o.live.data?.trafficSources} />
        </Panel>
      </div>
    </div>
  );
}
