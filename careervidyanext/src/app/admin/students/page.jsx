"use client";
// Admin · Students: server-paged list with search + registration-date filter,
// details popup, Excel export, and the offer / notification / university tools.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Building2, Download, Eye, Gift, GraduationCap, RefreshCw, Trash2, UserCheck, Users } from "lucide-react";
import {
  Badge, DataPanel, DataTable, DateRange, FilterBar, PageHeader, RowAction, StatCard, TablePagination, fmtDate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { studentService } from "@/services";
import Getuseroffer from "@/app/admin/components/GetuserOffer.jsx";
import NotificationManager from "@/app/admin/components/NotificationManager.jsx";
import Getuseruniversity from "@/app/admin/components/Getuseruniversity.jsx";

const TOOLS = [
  { id: "offer", label: "Offer students", icon: Gift },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "university", label: "University students", icon: Building2 },
];

const sourceLine = (s) =>
  [s?.utmSource, s?.utmCampaign, s?.referrer, s?.device].filter(Boolean).join(" · ");

async function exportStudents(filters) {
  const rows = await studentService.all(filters);
  if (!rows.length) return toast.info("No students match these filters");
  const XLSX = await import("xlsx");
  const data = rows.map((s) => ({
    Name: s.name || "", Email: s.email || "", Phone: s.mobileNumber || "", Gender: s.gender || "",
    DOB: s.dob ? fmtDate(s.dob) : "", Course: s.course || "", Branch: s.branch || "", Specialization: s.specialization || "",
    Address: s.addresses || "", City: s.city || "", State: s.state || "", "Subsidy Coupon": s.subsidyCoupon || "",
    "Registered On": fmtDate(s.createdAt), "Signed Up From": s.signupSource?.page || "", "Landing Page": s.signupSource?.landingPage || "",
    "UTM Source": s.signupSource?.utmSource || "", "UTM Campaign": s.signupSource?.utmCampaign || "", Referrer: s.signupSource?.referrer || "",
    Device: s.signupSource?.device || "", "Last Login": fmtDate(s.lastLoginAt, true), "Last Login Page": s.lastLoginPage || "",
    "Login Count": s.loginCount || 0, "Last Activity": fmtDate(s.lastActivity, true),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "Students");
  XLSX.writeFile(wb, `students_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function StudentDetails({ student, onClose }) {
  if (!student) return null;
  const s = student;
  const fields = [
    ["Name", s.name], ["Email", s.email], ["Phone", s.mobileNumber], ["Gender", s.gender],
    ["Date of birth", s.dob && fmtDate(s.dob)], ["Course", s.course], ["Branch", s.branch], ["Specialization", s.specialization],
    ["City", s.city], ["State", s.state], ["Address", s.addresses], ["University", s.interestedUniversity?.name], ["Coupon", ((c) => c?.code ? `${c.code} — ${c.label}${c.course || c.university ? ` (${[c.course, c.university].filter(Boolean).join(" · ")})` : ""}` : "")(s.coupon)], ["Subsidy", s.subsidyCoupon],
    ["Registered on", fmtDate(s.createdAt, true)], ["Signed up from", s.signupSource?.page], ["Landing page", s.signupSource?.landingPage],
    ["Came from", sourceLine(s.signupSource)], ["Last login", s.lastLoginAt && `${fmtDate(s.lastLoginAt, true)}${s.lastLoginPage ? ` — ${s.lastLoginPage}` : ""}`],
    ["Total logins", s.loginCount], ["Last activity", fmtDate(s.lastActivity, true)], ["Description", s.description],
  ];
  return (
    <Modal open onClose={onClose} title={s.name || "Student"} size="lg">
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className={label === "Address" || label === "Description" ? "sm:col-span-2" : ""}>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
            <dd className="break-words text-slate-700">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

export default function StudentsPage() {
  const qc = useQueryClient();
  const tb = useTableState({ pageSize: 20, filters: { fromDate: "", toDate: "" } });
  const [tool, setTool] = useState(null);
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);

  const list = useQuery({
    queryKey: ["admin", "students", tb.queryKey],
    queryFn: () => studentService.page(tb.params),
    placeholderData: keepPreviousData,
  });
  const total = useQuery({ queryKey: ["admin", "students", "total"], queryFn: () => studentService.page({ page: 1, limit: 1 }).then((r) => r.total) });
  const rows = list.data?.students || [];
  const filtered = { search: tb.debouncedSearch, fromDate: tb.filters.fromDate, toDate: tb.filters.toDate };

  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.name || "this student"}? This cannot be undone.`)) return;
    try {
      await studentService.remove(s._id);
      toast.success("Student deleted");
      qc.invalidateQueries({ queryKey: ["admin", "students"] });
    } catch {
      toast.error("Could not delete student");
    }
  };

  const doExport = async () => {
    setExporting(true);
    try {
      await exportStudents(filtered);
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: "name", label: "Student", primary: true,
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{s.name}</p>
          <p className="truncate text-xs text-slate-500">{s.email}</p>
        </div>
      ),
    },
    { key: "mobileNumber", label: "Phone", render: (s) => s.mobileNumber && <a href={`tel:${s.mobileNumber}`} onClick={(e) => e.stopPropagation()} className="text-primary hover:underline">{s.mobileNumber}</a> },
    {
      key: "course", label: "Course",
      render: (s) => (s.course || s.branch) && (
        <div className="max-w-[14rem]">
          <p className="truncate">{s.course}</p>
          <p className="truncate text-xs text-slate-400">{[s.branch, s.interestedUniversity?.name].filter(Boolean).join(" · ")}</p>
          {s.coupon?.code && <Badge tone="amber">{s.coupon.code} · {s.coupon.label}</Badge>}
        </div>
      ),
    },
    { key: "city", label: "Location", hideOnMobile: true, render: (s) => [s.city, s.state].filter(Boolean).join(", ") },
    {
      key: "source", label: "Signed up from",
      render: (s) => s.signupSource?.page && (
        <div className="max-w-[13rem]">
          <p className="truncate" title={s.signupSource.page}>{s.signupSource.page}</p>
          <p className="truncate text-xs text-slate-400">{sourceLine(s.signupSource) || "direct"}</p>
        </div>
      ),
    },
    {
      key: "lastLoginAt", label: "Last login",
      render: (s) => s.lastLoginAt && (
        <div>
          <p className="whitespace-nowrap">{fmtDate(s.lastLoginAt, true)}</p>
          {s.loginCount > 0 && <Badge tone="blue">{s.loginCount} logins</Badge>}
        </div>
      ),
    },
    { key: "createdAt", label: "Registered", render: (s) => <span className="whitespace-nowrap">{fmtDate(s.createdAt)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (s) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Eye} label="View details" tone="blue" onClick={() => setSelected(s)} />
          <RowAction icon={Trash2} label="Delete student" tone="red" onClick={() => remove(s)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Students"
        subtitle="Registered students, where they signed up from and when they last logged in."
        actions={TOOLS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTool((t) => (t === id ? null : id))}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition ${tool === id ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total students" value={total.data ?? "—"} loading={total.isPending} />
        <StatCard icon={GraduationCap} label="Matching filters" value={list.data?.total ?? "—"} tone="violet" loading={list.isPending} />
        <StatCard icon={UserCheck} label="On this page" value={rows.length} tone="green" loading={list.isPending} />
      </div>

      <DataPanel
        title="All students"
        count={list.data?.total}
        actions={
          <>
            <button onClick={() => list.refetch()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50" title="Refresh">
              <RefreshCw size={15} className={list.isFetching ? "animate-spin" : ""} /> <span className="hidden sm:inline">Refresh</span>
            </button>
            <button onClick={doExport} disabled={exporting} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              <Download size={15} /> {exporting ? "Exporting…" : "Export Excel"}
            </button>
          </>
        }
      >
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, email, phone, course, city…" dirty={tb.dirty} onClear={tb.reset}>
          <DateRange from={tb.filters.fromDate} to={tb.filters.toDate} fromKey="fromDate" toKey="toDate" onChange={tb.setFilter} />
        </FilterBar>
        <DataTable
          columns={columns}
          rows={rows}
          numbered
          offset={(tb.page - 1) * tb.pageSize}
          pending={list.isPending}
          fetching={list.isFetching}
          error={list.isError}
          onRetry={list.refetch}
          onRowClick={setSelected}
          emptyMessage={tb.dirty ? "No students match these filters" : "No students yet"}
        />
        <TablePagination page={tb.page} pageSize={tb.pageSize} total={list.data?.total || 0} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      <StudentDetails student={selected} onClose={() => setSelected(null)} />
      {tool === "offer" && <Getuseroffer onClose={() => setTool(null)} />}
      {tool === "notifications" && <NotificationManager onClose={() => setTool(null)} />}
      {tool === "university" && <Getuseruniversity onClose={() => setTool(null)} />}
    </div>
  );
}
