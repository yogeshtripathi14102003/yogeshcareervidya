"use client";
// "My Admissions": list + search/month filter + downloadable fee slip.
import { useState } from "react";
import { Download, Phone, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { downloadAdmissionSlip, useMyAdmissions } from "@/features/counsellor-dashboard";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const control = "rounded-full border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function CounsellorAdmissionsPage() {
  const t = useT();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");
  const [busyId, setBusyId] = useState(null);
  const { query, items } = useMyAdmissions({ search, month });

  const slip = async (a) => {
    setBusyId(a._id);
    try {
      await downloadAdmissionSlip(a);
    } catch {
      toast.error(t("Could not create the PDF"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Admissions"
        subtitle={`${t("Counsellor")}: ${user?.name || "—"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search students, phone…")} className={`${control} w-56 pl-9`} />
            </label>
            <select value={month} onChange={(e) => setMonth(e.target.value)} className={control} aria-label={t("Month")}>
              <option value="">{t("All months")}</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{t(m)}</option>
              ))}
            </select>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold">
              {items.length} {t("admissions")}
            </span>
          </div>
        }
      />

      <Panel query={query} bodyClassName="!p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
              <tr>
                <th className="p-4">{t("Date")}</th>
                <th className="p-4">{t("Student")}</th>
                <th className="p-4">{t("Course")}</th>
                <th className="p-4 text-center">{t("Final fee")}</th>
                <th className="p-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap p-4">{a.admissionDate ? new Date(a.admissionDate).toLocaleDateString("en-GB") : "—"}</td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{a.studentName}</p>
                    <p className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Phone size={10} /> {a.phone}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-700">{a.course}</p>
                    <p className="text-[10px] font-bold uppercase text-accent">{a.universityName}</p>
                  </td>
                  <td className="whitespace-nowrap p-4 text-center font-bold text-slate-800">₹{Math.floor(Number(a.c_totalFees || 0)).toLocaleString("en-IN")}</td>
                  <td className="whitespace-nowrap p-4 text-right">
                    <button
                      disabled={busyId === a._id}
                      onClick={() => slip(a)}
                      className="inline-flex items-center gap-2 rounded bg-accent px-3 py-1.5 text-[10px] font-bold text-white shadow-sm hover:bg-accent-dark disabled:opacity-50"
                    >
                      <Download size={12} /> {busyId === a._id ? t("Loading…") : t("Get slip")}
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-16 text-center font-bold uppercase text-slate-400">
                    {t("No admissions found")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
