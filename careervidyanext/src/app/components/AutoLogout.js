"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext.jsx";

const INACTIVITY_LIMIT_MS = 45 * 60 * 1000; // 45 minutes

// Sirf inhi roles ke liye inactivity auto-logout chalega.
const INCLUDED_ROLES = ["subadmin", "counselor"];

export default function AutoLogout() {
  const { isAuthenticated, role, logout } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!INCLUDED_ROLES.includes(role)) return; // admin/user ke liye skip

    let timer;
    const doLogout = () => logout({ redirectTo: "/login?reason=inactivity" });
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(doLogout, INACTIVITY_LIMIT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isAuthenticated, role, logout]);

  return null;
}