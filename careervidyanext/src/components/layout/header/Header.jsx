"use client";
// Site header = Subheader + logo + desktop mega menu + search + user menu + mobile drawer.
// Links live in src/config/navigation.js, contact details in src/config/site.js.
import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";

import Subheader from "@/app/components/Subheader.jsx";
import { useAuth } from "@/context/AuthContext.jsx";
import { useDisclosure } from "@/hooks/useDisclosure.js";
import { SITE } from "@/config/site.js";
import MegaMenu from "./MegaMenu.jsx";
import UserMenu from "./UserMenu.jsx";
import MobileSidebar from "./MobileSidebar.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { useAuthDialog } from "@/features/auth";
import SearchBar from "@/features/catalog/components/SearchBar.jsx";
import "@/app/layout/headr.css";

export default function Header() {
  const drawer = useDisclosure();
  const { openAuth } = useAuthDialog();
  const openLogin = () => openAuth();
  const pathname = usePathname();
  const { user, dashboardPath } = useAuth();
  const t = useT();

  const closeDrawer = drawer.close;
  useEffect(() => closeDrawer(), [pathname, closeDrawer]); // close drawer on navigation

  return (
    <>
      <Subheader />

      <header className="header-container">
        <div className="header-inner">
          <Link href="/" className="logo-wrapper" aria-label={`${SITE.name} home`}>
            <div className="logo-box">
              <Image src={SITE.logo.src} alt={SITE.logo.alt} width={SITE.logo.width} height={SITE.logo.height} className="logo-img" priority />
              <Image src={SITE.badge.src} alt={SITE.badge.alt} width={SITE.badge.width} height={SITE.badge.height} className="counselling-badge" priority />
            </div>
          </Link>

          <div className="santa-header-animation" aria-hidden="true">
            <Image src="/video/santa.gif" alt="" width={65} height={45} unoptimized className="santa-gif" />
          </div>

          <MegaMenu />

          <div className="right-actions desktop-only">
            {/* Live search: courses, universities, specializations, articles, domains */}
            <SearchBar variant="header" placeholder={t("Explore Courses")} />
            <UserMenu onLogin={openLogin} />
          </div>

          <div className="mobile-actions mobile-only">
            <Link href="/search" className="rounded-full p-2 text-[var(--cv-primary)]" aria-label={t("Search courses and universities")}>
              <Search size={22} />
            </Link>
            {user ? (
              <Link href={dashboardPath} className="mobile-user-name">{t("Hi, {name}", { name: user.name || "User" })}</Link>
            ) : (
              <button type="button" onClick={openLogin} className="mobile-signup-btn">{t("Login")}</button>
            )}
            <button type="button" className="menu-toggle-btn" onClick={drawer.open} aria-label={t("Open menu")} aria-expanded={drawer.isOpen}>
              <Menu size={26} />
            </button>
          </div>
        </div>

        <MobileSidebar open={drawer.isOpen} onClose={drawer.close} onLogin={openLogin} />
      </header>

    </>
  );
}
