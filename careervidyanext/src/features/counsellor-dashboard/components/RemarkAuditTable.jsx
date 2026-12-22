"use client";
import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useT } from "@/context/PreferencesContext.jsx";
import { STATUS_COLORS, leadPhone, statusLabel } from "../lib/leadUtils.js";
import { entryDate, entryText, fmtIST, remarkTotal } from "../lib/remarkUtils.js";

export default function RemarkAuditTable({ rows, offset, hideEntries }) {
  const t = useT();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[800px] text-[11px]">
        <thead className="border-b bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
          <tr>
            <th className="w-10 p-3 text-left">#</th>
            <th className="p-3 text-left">{t("Lead details")}</th>
            <th className="p-3 text-left">{t("Status")}</th>
            <th className="p-3 text-center">{t("Interactions")}</th>
            <th className="min-w-[340px] p-3 text-left">{t("Remarks in period")}</th>
            <th className="p-3 text-left">{t("Last update (IST)")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(({ lead, entries }, i) => {
            const phone = leadPhone(lead);
            const total = remarkTotal(lead);
            const shown = hideEntries ? [] : [...entries].reverse();
            return (
              <tr key={lead._id} className={total === 0 ? "bg-rose-50/30" : "hover:bg-slate-50"}>
                <td className="p-3 font-bold text-slate-400">{offset + i + 1}</td>
                <td className="p-3">
                  <p className="text-[11px] font-black uppercase text-slate-800">{lead.name || t("Unknown")}</p>
                  {phone && (
                    <div className="mt-1 flex items-center gap-1.5">
                      <a href={`tel:${phone}`} className="flex items-center gap-1 rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-primary hover:underline">
                        <Phone size={8} /> {phone}
                      </a>
                      <a href={`https://wa.me/${String(phone).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-emerald-500" aria-label="WhatsApp">
                        <FaWhatsapp size={14} />
                      </a>
                    </div>
                  )}
                </td>
                <td className="p-3">
                  <span className={`whitespace-nowrap rounded-full border px-2 py-1 text-[9px] font-black uppercase ${STATUS_COLORS[lead.status || "New"] || "border-slate-200 bg-slate-50 text-slate-500"}`}>
                    {t(statusLabel(lead.status || "New"))}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black ${total ? "bg-slate-50 text-slate-700" : "border-rose-200 bg-rose-100 text-rose-700"}`}>
                    {total ? `${total} ${t("logs")}` : t("No remarks")}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex max-h-28 flex-col gap-1 overflow-y-auto pr-1">
                    {shown.length ? (
                      shown.map((e, k) => (
                        <div key={e._id || k} className="rounded border border-slate-200 bg-slate-50 p-1.5">
                          <p className="mb-0.5 text-[9px] font-black text-slate-400">{e.dateIST || fmtIST(entryDate(e, lead.updatedAt))}</p>
                          <p className="text-[10px] font-bold leading-tight text-slate-800">{entryText(e)}</p>
                        </div>
                      ))
                    ) : (
                      <span className="text-[10px] font-bold italic text-rose-400">{t("No remarks in this period")}</span>
                    )}
                  </div>
                </td>
                <td className="whitespace-nowrap p-3 font-semibold text-slate-500">{lead.updatedAtIST || fmtIST(lead.updatedAt || lead.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
