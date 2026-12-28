"use client";
// Student dashboard frame: same DashboardShell (and theme) as admin and counsellor.
// Menu: src/config/dashboardNavigation.js → STUDENT_NAV
import { useAuth } from "@/context/AuthContext.jsx";
import RoleGuard from "@/app/components/RoleGuard.jsx";
import StudentNotificationBell from "@/app/user/components/StudentNotificationBell.jsx";
import { DashboardShell } from "@/components/dashboard";
import { STUDENT_NAV } from "@/config/dashboardNavigation.js";
import { disconnectSocket } from "@/lib/socket.js";

// Short, readable ID shown under the name: last 4 characters of the account id.
const studentId = (u) => {
  const raw = String(u?._id || u?.id || "");
  return raw ? `#CV-${raw.slice(-4).toUpperCase()}` : "";
};

export default function UserLayout({ children }) {
  return (
    <RoleGuard allow={["user"]}>
      <StudentShell>{children}</StudentShell>
    </RoleGuard>
  );
}

function StudentShell({ children }) {
  const { user, logout } = useAuth();
  if (!user) return null; // RoleGuard shows the loading state

  const handleLogout = () => {
    disconnectSocket();
    logout({ redirectTo: "/" });
  };

  return (
    <DashboardShell
      nav={STUDENT_NAV}
      title="Student"
      user={user}
      bell={<StudentNotificationBell />}
      onLogout={handleLogout}
      sideVariant="light"
      profile={{ name: user.name || "Student", id: studentId(user) }}
    >
      <div className="mx-auto max-w-6xl">{children}</div>
    </DashboardShell>
  );
}
