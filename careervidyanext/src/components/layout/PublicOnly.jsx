"use client";
// Renders its children on the public website only: the dashboards (admin,
// counsellor, student) have their own UI and must not get the floating
// WhatsApp / chatbot buttons over their tables.
import { usePathname } from "next/navigation";

const DASHBOARD_PREFIXES = ["/admin", "/counsellor-dashboard", "/user"];

export const isDashboardPath = (path = "") => DASHBOARD_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

export default function PublicOnly({ children }) {
  const pathname = usePathname();
  return isDashboardPath(pathname) ? null : children;
}
