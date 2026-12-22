"use client";
import { LogOut, Menu } from "lucide-react";
import PreferenceControls from "@/components/layout/header/PreferenceControls.jsx";
import { useT } from "@/context/PreferencesContext.jsx";

const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "U";

export default function Topbar({ title, user, bell, extra, onMenu, onLogout }) {
  const t = useT();
  return (
    <header className="cv-top">
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" className="cv-top-menu" onClick={onMenu} aria-label={t("Toggle sidebar")}>
          <Menu size={20} />
        </button>
        <h1 className="cv-top-title truncate">
          <span className="sm:hidden">{t(title)}</span>
          <span className="hidden sm:inline">{t("{role} Portal", { role: title })}</span>
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {extra}
        <PreferenceControls variant="panel" className="cv-top-prefs" />
        {bell}
        {user && (
          <div className="cv-top-user" title={user.email || user.name}>
            <span className="cv-top-avatar" aria-hidden="true">{initials(user.name)}</span>
            <span className="hidden lg:flex flex-col leading-tight">
              <span className="text-sm font-semibold text-slate-800 truncate max-w-[10rem]">{user.name || "User"}</span>
              {user.status && <span className="text-[11px] font-medium text-emerald-600 uppercase">{user.status}</span>}
            </span>
          </div>
        )}
        {onLogout && (
          <button type="button" onClick={onLogout} className="cv-top-logout">
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{t("Logout")}</span>
          </button>
        )}
      </div>
    </header>
  );
}
