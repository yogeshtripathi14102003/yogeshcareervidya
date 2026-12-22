"use client";
// Sends a page_view to GTM on every page, including in-app navigation
// (Next.js changes pages without a reload, so GTM's own "Page View" trigger
// only ever sees the first page of a visit). Also tells GTM whether the
// visitor is logged in.
import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext.jsx";
import { gtmPageView, gtmSetUser } from "@/lib/gtm.js";

function Tracker() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString();
  const last = useRef("");
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return; // send user state first, then the page view
    gtmSetUser(user);
  }, [user, isLoading]);

  useEffect(() => {
    if (isLoading) return;
    const url = search ? `${pathname}?${search}` : pathname;
    if (url === last.current) return;
    last.current = url;
    // Wait a tick so the new page's <title> is in place.
    const id = setTimeout(() => gtmPageView(url), 0);
    return () => clearTimeout(id);
  }, [pathname, search, isLoading]);

  return null;
}

export default function GtmRouteTracker() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  );
}
