"use client";
// Chart widgets for the admin overview (recharts). Pure UI: data comes in as props.
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useT } from "@/context/PreferencesContext.jsx";

const AXIS = { fontSize: 11, fill: "#64748b" };
const GRID = "#eef2f7";
const tooltipStyle = { borderRadius: 12, border: "1px solid #e5e9f2", boxShadow: "0 10px 25px -12px rgba(15,23,42,.25)", fontSize: 12 };

export function VisitorTrendChart({ data }) {
  const t = useT();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="cvVisits" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, t("Visitors")]} />
        <Area type="monotone" dataKey="visits" stroke="#2563eb" strokeWidth={2.5} fill="url(#cvVisits)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MonthlyChart({ data }) {
  const t = useT();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="month" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f1f5f9" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={(v) => t(v)} />
        <Bar dataKey="students" name="Students" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={18} />
        <Bar dataKey="queries" name="Queries" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, total, centerLabel }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="100%" paddingAngle={data.some((d) => d.value) ? 3 : 0} stroke="none">
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [v, t(n)]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-bold text-slate-900">{total}</p>
            <p className="text-[11px] text-slate-500">{t(centerLabel)}</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {data.map((d) => {
          const pct = total ? Math.round((d.value / total) * 100) : 0;
          return (
            <li key={d.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  {t(d.name)}
                </span>
                <span className="font-semibold text-slate-800">{d.value} <span className="font-normal text-slate-400">({pct}%)</span></span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: d.color }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
