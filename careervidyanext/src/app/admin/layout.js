"use client";
// Admin / sub-admin dashboard frame. Menu: src/config/dashboardNavigation.js
// Look & feel: src/components/dashboard/ (one theme for every dashboard).
import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext.jsx";
import RoleGuard from "@/app/components/RoleGuard.jsx";
import AdminNotificationBell from "@/app/admin/components/AdminNotificationBell.jsx";
import { DashboardShell } from "@/components/dashboard";
import { ADMIN_NAV, filterNav } from "@/config/dashboardNavigation.js";
import { disconnectSocket } from "@/lib/socket.js";

export default function AdminLayout({ children }) {
  return (
    <RoleGuard allow={["admin", "subadmin"]}>
      <AdminShell>{children}</AdminShell>
    </RoleGuard>
  );
}

function AdminShell({ children }) {
  const { user, role, permissions, logout } = useAuth();
  const nav = useMemo(() => filterNav(ADMIN_NAV, { role, permissions }), [role, permissions]);

  const handleLogout = () => {
    disconnectSocket();
    logout({ redirectTo: "/login" });
  };

  return (
    <DashboardShell
      nav={nav}
      title={role === "subadmin" ? "Sub-admin" : "Admin"}
      user={user}
      bell={<AdminNotificationBell />}
      onLogout={handleLogout}
    >
      {children}
    </DashboardShell>
  );
}
