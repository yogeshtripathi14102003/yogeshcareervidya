"use client";
// Site header = Subheader + logo + desktop mega menu + search + user menu + mobile drawer.
// Links live in src/config/navigation.js, contact details in src/config/site.js.
import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import Subheader from "@/app/components/Subheader.jsx";
import { useDisclosure } from "@/hooks/useDisclosure.js";
import { SITE } from "@/config/site.js";
import MegaMenu from "./MegaMenu.jsx";
import UserMenu from "./UserMenu.jsx";
import MobileSidebar from "./MobileSidebar.jsx";
import MobileBottomNav from "./MobileBottomNav.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { useAuthDialog } from "@/features/auth";
import SearchBar from "@/features/catalog/components/SearchBar.jsx";
import { SuggestButton } from "@/features/suggest/SuggestLauncher.jsx";
import "@/app/layout/headr.css";

export default function Header() {
  const drawer = useDisclosure();
  const { openAuth } = useAuthDialog();
  const openLogin = () => openAuth();
  const pathname = usePathname();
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


          <MegaMenu />

          <div className="right-actions desktop-only">
            {/* Live search: courses, universities, specializations, articles, domains */}
            <SuggestButton />
            <SearchBar variant="header" placeholder={t("Explore Courses")} />
            <UserMenu onLogin={openLogin} />
          </div>

          <div className="mobile-actions mobile-only">
            {/* Search and Login are in the bottom bar on phones (MobileBottomNav). */}
            <SuggestButton compact />
            <button type="button" className="menu-toggle-btn" onClick={drawer.open} aria-label={t("Open menu")} aria-expanded={drawer.isOpen}>
              <Menu size={26} />
            </button>
          </div>
        </div>

        <MobileSidebar open={drawer.isOpen} onClose={drawer.close} onLogin={openLogin} />
      </header>
      <MobileBottomNav />

    </>
  );
}
