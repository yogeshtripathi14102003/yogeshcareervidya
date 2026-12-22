"use client";
// One editable lead row: status, next follow-up and a remark, saved together.
import { useState } from "react";
import { Save } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { LEAD_STATUSES, toLocalInput } from "../constants.js";

const field = "w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function LeadQuickRow({ lead, onSave, saving }) {
  const t = useT();
  const [status, setStatus] = useState(lead.status || "New");
  const [followUpDate, setDate] = useState(toLocalInput(lead.followUpDate));
  const [remark, setRemark] = useState("");

  return (
    <tr className="align-top hover:bg-slate-50">
      <td className="p-3">
        <p className="font-semibold text-slate-800">{lead.name}</p>
        <p className="text-xs text-slate-500">{lead.phone}</p>
      </td>
      <td className="p-3">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={field} aria-label={t("Status")}>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{t(s)}</option>
          ))}
        </select>
      </td>
      <td className="space-y-2 p-3">
        <input type="datetime-local" value={followUpDate} onChange={(e) => setDate(e.target.value)} className={field} aria-label={t("Next follow-up")} />
        <input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder={t("Add remark…")} className={field} />
      </td>
      <td className="p-3 text-center">
        <button
          onClick={() => onSave({ id: lead._id, status, remark, followUpDate }, { onSuccess: () => setRemark("") })}
          disabled={saving}
          className="rounded-lg bg-primary p-2 text-white shadow transition hover:bg-primary-dark active:scale-95 disabled:opacity-50"
          title={t("Save")}
        >
          <Save size={14} />
        </button>
      </td>
    </tr>
  );
}
