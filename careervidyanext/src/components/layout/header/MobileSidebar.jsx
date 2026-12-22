"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Search, ChevronDown, ChevronRight, PhoneCall, LogOut, Briefcase, Phone } from "lucide-react";
import { MOBILE_SECTIONS } from "@/config/navigation.js";
import { SITE } from "@/config/site.js";
import { useAuth } from "@/context/AuthContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import { dashboardLabel } from "./UserMenu.jsx";
import PreferenceControls from "./PreferenceControls.jsx";
import { useT } from "@/context/PreferencesContext.jsx";

export default function MobileSidebar({ open, onClose, onLogin }) {
  const [openSection, setOpenSection] = useState(null); // one accordion at a time
  const pathname = usePathname();
  const { user, role, dashboardPath, logout } = useAuth();
  useLockBodyScroll(open);
  const t = useT();

  const isActive = (href) => pathname === href;
  const initial = (user?.name || "U").trim().charAt(0).toUpperCase();

  return (
    <div className={`mobile-sidebar-overlay ${open ? "active" : ""}`} onClick={onClose}>
      <aside
        className={`mobile-sidebar ${open ? "open" : ""}`}
        onClick={(e) => e.stopPropagation()}
        aria-hidden={!open}
        aria-label={t("Open menu")}
      >
        <div className="sidebar-header">
          <Link href="/" onClick={onClose}>
            <Image src={SITE.logo.src} alt={SITE.logo.alt} width={SITE.logo.width} height={SITE.logo.height} className="sidebar-logo" />
          </Link>
          <button type="button" onClick={onClose} className="sidebar-close" aria-label={t("Close menu")}>
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-body">
          {user && (
            <Link href={dashboardPath} className="sidebar-user-card" onClick={onClose}>
              <span className="sidebar-avatar">{initial}</span>
              <span className="sidebar-user-info">
                <strong>{t("Hi, {name}", { name: user.name || "User" })}</strong>
                <small>{t(dashboardLabel(role))} →</small>
              </span>
            </Link>
          )}

          <Link href="/our-team" className="sidebar-cta" onClick={onClose}>
            <span className="sidebar-cta-icon"><PhoneCall size={18} /></span>
            <span className="sidebar-cta-text">
              <strong>{t("FREE EXPERT GUIDANCE")}</strong>
              <small>{t("Talk to our career experts")}</small>
            </span>
            <ChevronRight size={18} />
          </Link>

          <div className="sidebar-prefs">
            <PreferenceControls variant="panel" />
          </div>

          <p className="sidebar-label">{t("Browse")}</p>
          {MOBILE_SECTIONS.map(({ key, label, icon: Icon, items, viewAll }) => {
            const isOpen = openSection === key;
            return (
              <div key={key} className={`sidebar-accordion ${isOpen ? "is-open" : ""}`}>
                <button type="button" className="sidebar-accordion-trigger" onClick={() => setOpenSection(isOpen ? null : key)} aria-expanded={isOpen}>
                  <span className="sidebar-accordion-icon"><Icon size={17} /></span>
                  <span className="sidebar-accordion-label">{t(label)}</span>
                  <ChevronDown size={16} className="sidebar-accordion-chevron" />
                </button>
                {isOpen && (
                  <div className="sidebar-sub">
                    {items.map(({ href, label: itemLabel, badge }) => (
                      <Link key={href} href={href} onClick={onClose} className={isActive(href) ? "active" : ""}>
                        <span>{t(itemLabel)}</span>
                        {badge && <em className="sidebar-badge">{t(badge)}</em>}
                      </Link>
                    ))}
                    {viewAll && (
                      <Link href={viewAll.href} onClick={onClose} className="sidebar-view-all">
                        {t(viewAll.label)} <ChevronRight size={14} />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <p className="sidebar-label">{t("Quick Links")}</p>
          <Link href="/search" onClick={onClose} className={`sidebar-link ${isActive("/search") ? "active" : ""}`}>
            <span className="sidebar-accordion-icon"><Search size={17} /></span>
            {t("Search Courses")}
          </Link>
          <Link href="/career" onClick={onClose} className={`sidebar-link ${isActive("/career") ? "active" : ""}`}>
            <span className="sidebar-accordion-icon"><Briefcase size={17} /></span>
            {t("Career")}
          </Link>
          <a href={`tel:${SITE.phones.newStudent.tel}`} className="sidebar-link">
            <span className="sidebar-accordion-icon"><Phone size={17} /></span>
            {t("Call {phone}", { phone: SITE.phones.newStudent.display })}
          </a>
        </div>

        <div className="sidebar-footer">
          {user ? (
            <button type="button" onClick={() => logout({ redirectTo: "/" })} className="mobile-logout-btn">
              <LogOut size={17} /> {t("Logout")}
            </button>
          ) : (
            <button type="button" onClick={() => { onLogin(); onClose(); }} className="mobile-sidebar-signup">
              {t("Login / Signup")}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
