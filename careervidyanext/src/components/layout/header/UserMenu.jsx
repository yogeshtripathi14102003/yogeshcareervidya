"use client";
import Link from "next/link";
import { User, ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext.jsx";
import { useDisclosure, useDismiss } from "@/hooks/useDisclosure.js";
import { useT } from "@/context/PreferencesContext.jsx";

const DASHBOARD_LABEL = { admin: "Admin Dashboard", subadmin: "Admin Dashboard", counselor: "Counsellor Dashboard", user: "My Dashboard" };

export const dashboardLabel = (role) => DASHBOARD_LABEL[role] || "My Dashboard";

/** Desktop: "Hi, name ▾" dropdown (closes on outside click / Esc), or the Login button. */
export default function UserMenu({ onLogin }) {
  const { user, role, dashboardPath, logout } = useAuth();
  const menu = useDisclosure();
  const ref = useDismiss(menu.close, menu.isOpen);
  const t = useT();

  if (!user) {
    return (
      <button type="button" onClick={onLogin} className="btn1-primary">
        {t("Login")}
      </button>
    );
  }

  return (
    <div className="user-dropdown-container" ref={ref}>
      <button type="button" className="user-dropdown-trigger" onClick={menu.toggle} aria-haspopup="menu" aria-expanded={menu.isOpen} title={user.name || undefined} aria-label={t("Hi, {name}", { name: user.name || "User" })}>
        <User size={16} />
        <span className="cv-user-name">{t("Hi, {name}", { name: (user.name || "User").trim().split(/\s+/)[0] })}</span>
        <ChevronDown size={13} style={{ transform: menu.isOpen ? "rotate(180deg)" : "none", transition: "0.3s" }} />
      </button>
      {menu.isOpen && (
        <div className="user-dropdown-menu" role="menu">
          <Link href={dashboardPath} onClick={menu.close} className="dropdown-item" role="menuitem">
            {t(dashboardLabel(role))}
          </Link>
          <button type="button" onClick={() => logout({ redirectTo: "/" })} className="logout-btn-dropdown" role="menuitem">
            {t("Logout")}
          </button>
        </div>
      )}
    </div>
  );
}
