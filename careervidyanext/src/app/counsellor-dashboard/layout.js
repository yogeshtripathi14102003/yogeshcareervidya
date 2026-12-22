"use client";
// Counsellor dashboard frame. Menu: src/config/dashboardNavigation.js
// Look & feel: src/components/dashboard/ (same theme as the admin dashboard).
import { useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext.jsx";
import RoleGuard from "@/app/components/RoleGuard.jsx";
import NotificationBell from "@/app/counsellor-dashboard/components/NotificationBell.jsx";
import { DashboardShell } from "@/components/dashboard";
import { COUNSELOR_NAV, filterNav } from "@/config/dashboardNavigation.js";
import { ENDPOINTS } from "@/lib/api";
import { http } from "@/services";
import { disconnectSocket } from "@/lib/socket.js";

const HEARTBEAT_MS = 60 * 1000;

export default function CounselorLayout({ children }) {
  return (
    <RoleGuard allow={["counselor"]} fallback="/counsellor-login">
      <CounselorShell>{children}</CounselorShell>
    </RoleGuard>
  );
}

/** Tells the backend this counsellor is online (drives "Counsellors Online" + working hours). */
function useCounselorHeartbeat() {
  useEffect(() => {
    const beat = () => http.post(ENDPOINTS.counselor.sessionHeartbeat).catch(() => {});
    beat();
    const id = setInterval(beat, HEARTBEAT_MS);
    return () => clearInterval(id);
  }, []);
}

function CounselorShell({ children }) {
  const { user, logout } = useAuth();
  useCounselorHeartbeat();

  const nav = useMemo(() => filterNav(COUNSELOR_NAV, { isTeamLead: !!user?.isTeamLead }), [user?.isTeamLead]);

  if (!user) return null; // RoleGuard shows the loading state

  const handleLogout = () => {
    disconnectSocket();
    logout({ redirectTo: "/counsellor-login" });
  };

  return (
    <DashboardShell
      nav={nav}
      title="Counsellor"
      user={user}
      bell={<NotificationBell />}
      onLogout={handleLogout}
      locked={user.status?.toLowerCase() !== "active"}
    >
      <div className="mx-auto max-w-7xl">{children}</div>
    </DashboardShell>
  );
}
