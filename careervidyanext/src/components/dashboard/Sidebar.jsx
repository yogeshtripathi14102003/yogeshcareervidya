"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Lock, Search, UserRound, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { SITE } from "@/config/site.js";

const isActive = (pathname, href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

// variant "light": white menu with the person's name on top (student dashboard).
// Nav items may also be { heading: "Resources" } and carry badge: "EARN".
export default function Sidebar({ nav, title, open, onClose, locked, variant = "dark", profile = null }) {
  const t = useT();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [openGroups, setOpenGroups] = useState({});

  // Auto-expand the group that holds the current page.
  useEffect(() => {
    const group = nav.find((g) => g.children?.some((c) => isActive(pathname, c.href)));
    if (group) setOpenGroups((s) => (s[group.id] ? s : { ...s, [group.id]: true }));
  }, [pathname, nav]);

  // Search filters items by their (translated or English) label.
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nav;
    const hit = (i) => i.label.toLowerCase().includes(q) || t(i.label).toLowerCase().includes(q);
    return nav
      .filter((i) => !i.heading)
      .map((i) => (i.children ? { ...i, children: i.children.filter(hit) } : hit(i) ? i : null))
      .filter((i) => i && (!i.children || i.children.length));
  }, [nav, query, t]);

  const searching = query.trim().length > 0;

  const renderLink = (item, nested = false) => {
    const Icon = item.icon;
    const active = isActive(pathname, item.href);
    return (
      <li key={item.href}>
        <Link
          href={locked ? "#" : item.href}
          aria-current={active ? "page" : undefined}
          aria-disabled={locked || undefined}
          onClick={(e) => locked && e.preventDefault()}
          className={`cv-side-link ${nested ? "is-nested" : ""} ${active ? "is-active" : ""} ${locked ? "is-locked" : ""}`}
        >
          {Icon && <Icon size={nested ? 15 : 17} className="cv-side-icon" aria-hidden="true" />}
          <span className="truncate">{t(item.label)}</span>
          {item.badge && <span className="cv-side-badge">{t(item.badge)}</span>}
          {locked && <Lock size={13} className="ml-auto opacity-70" aria-hidden="true" />}
        </Link>
      </li>
    );
  };

  return (
    <aside className={`cv-side ${variant === "light" ? "cv-side--light" : ""} ${open ? "is-open" : ""}`} aria-label={t("Dashboard")}>
      <div className="cv-side-brand">
        <Link href="/" className="cv-side-logo" aria-label={SITE.name}>
          <Image src={SITE.logo.src} alt={SITE.logo.alt} width={104} height={38} className="h-8 w-auto brightness-0 invert" />
        </Link>
        <span className="cv-side-role">{title}</span>
        <button type="button" className="cv-side-close" onClick={onClose} aria-label={t("Close menu")}>
          <X size={18} />
        </button>
      </div>

      {profile && (
        <div className="cv-side-profile">
          <span className="cv-side-avatar" aria-hidden="true">
            <UserRound size={26} />
            <span className="cv-side-online" />
          </span>
          <p className="cv-side-name">{profile.name}</p>
          {profile.id && <p className="cv-side-id">{t("Student ID")}: {profile.id}</p>}
        </div>
      )}

      {variant !== "light" && (
      <div className="cv-side-search">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Search menu…")}
          aria-label={t("Search menu…")}
        />
      </div>
      )}

      <nav className="cv-side-nav">
        {items.length === 0 && <p className="cv-side-empty">{t("No menu items match.")}</p>}
        <ul>
          {items.map((item) => {
            if (item.heading) return <li key={`h-${item.heading}`} className="cv-side-heading">{t(item.heading)}</li>;
            if (!item.children) return renderLink(item);
            const Icon = item.icon;
            const expanded = searching || !!openGroups[item.id];
            const childActive = item.children.some((c) => isActive(pathname, c.href));
            return (
              <li key={item.id} className="cv-side-group">
                <button
                  type="button"
                  className={`cv-side-link cv-side-group-btn ${childActive ? "has-active" : ""}`}
                  aria-expanded={expanded}
                  onClick={() => setOpenGroups((s) => ({ ...s, [item.id]: !s[item.id] }))}
                >
                  {Icon && <Icon size={17} className="cv-side-icon" aria-hidden="true" />}
                  <span className="truncate">{t(item.label)}</span>
                  <ChevronDown size={15} className={`ml-auto transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {expanded && <ul className="cv-side-sub">{item.children.map((c) => renderLink(c, true))}</ul>}
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
