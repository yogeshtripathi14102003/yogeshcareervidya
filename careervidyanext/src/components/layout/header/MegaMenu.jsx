"use client";
import Link from "next/link";
import { ChevronDown, Phone, Clock } from "lucide-react";
import { MEGA_MENUS, WHY_CAREERVIDYA, MORE_RESOURCES, CAREER_FINDER, IMPACT_STATS, RECOGNITION } from "@/config/navigation.js";
import { SITE } from "@/config/site.js";
import { useT } from "@/context/PreferencesContext.jsx";

export function ColHeading({ children }) {
  const t = useT();
  return (
    <div className="mega-col-heading">
      <span className="mega-col-heading-dash" />
      <p className="mega-col-heading-text">{typeof children === "string" ? t(children) : children}</p>
    </div>
  );
}

export function MenuItem({ href, label, icon: Icon }) {
  const t = useT();
  return (
    <Link href={href} className="mega-menu-item">
      {Icon && (
        <span className="mega-icon-chip chip-primary">
          <Icon size={15} strokeWidth={2} />
        </span>
      )}
      {t(label)}
    </Link>
  );
}

function ListMenu({ menu }) {
  const t = useT();
  return (
    <div className="mega-menu-wrap">
      <Link href={menu.href} className="flex items-center gap-1">
        {t(menu.label)} <ChevronDown size={13} className="chevron-icon" />
      </Link>
      <div className="mega-panel">
        <div className={`mega-panel-inner ${menu.layout || ""}`}>
          {menu.columns.map((col) => (
            <div key={col.heading}>
              <ColHeading>{col.heading}</ColHeading>
              {col.items.map((item) => <MenuItem key={item.href} {...item} />)}
            </div>
          ))}
          {menu.viewAll && (
            <div className="mega-panel-footer">
              <Link href={menu.viewAll.href}>{t(menu.viewAll.label)}</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MoreMenu() {
  const { newStudent, existingStudent } = SITE.phones;
  const t = useT();
  return (
    <div className="mega-menu-wrap mega-menu-wrap--more">
      <span className="flex items-center gap-1" style={{ cursor: "pointer" }} tabIndex={0} aria-haspopup="true">
        {t("MORE")} <ChevronDown size={13} className="chevron-icon" />
      </span>
      <div className="mega-panel">
        <div className="mega-panel-inner mega-panel-inner--more">
          <div>
            <ColHeading>Why Career Vidya?</ColHeading>
            {WHY_CAREERVIDYA.map((item) => <MenuItem key={item.href} {...item} />)}
            <Link href={CAREER_FINDER.href} className="mega-career-finder-btn">
              {t(CAREER_FINDER.label)}
              <span className="mega-career-finder-badge">{t(CAREER_FINDER.badge)}</span>
            </Link>
          </div>

          <div>
            <ColHeading>Resources</ColHeading>
            {MORE_RESOURCES.map((item) => <MenuItem key={item.href} {...item} />)}
          </div>

          <div>
            <ColHeading>Our Impact</ColHeading>
            <div className="mega-stats-grid">
              {IMPACT_STATS.map(({ icon: Icon, num, label }) => (
                <div key={label} className="mega-stat-card">
                  <div className="mega-stat-icon"><Icon size={18} /></div>
                  <p className="mega-stat-num">{num}</p>
                  <p className="mega-stat-label">{t(label)}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <ColHeading>Recognition</ColHeading>
            <div className="mega-award-card">
              <div className="mega-award-badge">{RECOGNITION.badge}</div>
              <p className="mega-award-title">{RECOGNITION.title}</p>
              <p className="mega-award-sub">{t(RECOGNITION.sub)}</p>
            </div>
            <div className="mega-live-pill">
              <div className="mega-live-dot" />
              <span className="mega-live-text">{t(RECOGNITION.trust)}</span>
            </div>
          </div>

          <div>
            <ColHeading>Find Us</ColHeading>
            {[newStudent, existingStudent].map((p) => (
              <a key={p.tel} href={`tel:${p.tel}`} className="mega-menu-item">
                <span className="mega-icon-chip chip-primary"><Phone size={15} strokeWidth={2} /></span>
                {t(p.label)}: {p.display}
              </a>
            ))}
            <div className="mega-menu-item">
              <span className="mega-icon-chip chip-primary"><Clock size={15} strokeWidth={2} /></span>
              {t("Visit Us: {hours}", { hours: SITE.hours })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MegaMenu() {
  const t = useT();
  return (
    <nav className="nav-center desktop-only" aria-label="Main">
      <Link href="/our-team" className="flex items-center gap-1">{t("FREE EXPERT GUIDANCE")}</Link>
      {MEGA_MENUS.map((menu) => <ListMenu key={menu.key} menu={menu} />)}
      <MoreMenu />
    </nav>
  );
}
