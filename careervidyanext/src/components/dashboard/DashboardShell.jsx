"use client";
// One layout for every dashboard (admin, sub-admin, counsellor): navy sidebar,
// white top bar, light content area. A single theme; no dark-mode switch.
//
//   <DashboardShell nav={ADMIN_NAV} title="Admin" bell={<AdminNotificationBell />} onLogout={...}>
//     {children}
//   </DashboardShell>
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import "./dashboard.css";

export default function DashboardShell({
  nav,
  title,
  user,
  bell = null,
  topbarExtra = null,
  onLogout,
  locked = false,
  sideVariant = "dark",
  profile = null,
  children,
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useLockBodyScroll(open);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => setOpen(false), [pathname]);

  // The old admin layout could leave "dark" on <html>; the dashboard is light-only now.
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    try { localStorage.removeItem("theme"); } catch { /* ignore */ }
  }, []);

  return (
    <div className="cv-dash">
      <Sidebar nav={nav} title={title} open={open} onClose={() => setOpen(false)} locked={locked} variant={sideVariant} profile={profile} />
      {open && <div className="cv-dash-overlay" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="cv-dash-main">
        <Topbar
          title={title}
          user={user}
          bell={bell}
          extra={topbarExtra}
          onMenu={() => setOpen(true)}
          onLogout={onLogout}
        />
        <main className="cv-dash-content">{children}</main>
      </div>
    </div>
  );
}
