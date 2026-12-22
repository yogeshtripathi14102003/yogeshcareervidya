"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ENDPOINTS } from "@/lib/api";
import { session, dashboardPathFor } from "@/lib/auth/session.js";
import { markSessionLogin, endAnalyticsSession } from "@/lib/analytics.js";

/**
 * Centralized authentication state — use `useAuth()` everywhere.
 * Storage is handled by src/lib/auth/session.js (never touch localStorage directly).
 */
const AuthContext = createContext(null);

const PROFILE_ENDPOINTS = {
  admin: ENDPOINTS.auth.me,
  subadmin: ENDPOINTS.auth.me,
  counselor: ENDPOINTS.counselor.me,
  user: ENDPOINTS.students.me,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const hydrating = useRef(false);

  const clearLocalSession = useCallback(() => {
    session.clear();
    setUser(null);
    setRole(null);
  }, []);

  const hydrate = useCallback(async () => {
    if (hydrating.current) return;
    hydrating.current = true;
    try {
      const storedRole = session.getRole();
      if (!session.getToken() || !storedRole) {
        clearLocalSession();
        return;
      }

      const res = await api.get(PROFILE_ENDPOINTS[storedRole] || PROFILE_ENDPOINTS.user);

      let profile = null;
      if (storedRole === "admin" || storedRole === "subadmin") {
        // getAdminProfile returns { success, role, permissions } — merge with cached name/email.
        profile = res.data.role ? { ...session.getUser(), role: res.data.role, permissions: res.data.permissions || [] } : null;
      } else {
        profile = res.data.student || res.data.data || res.data.user || null;
      }

      if (!profile) {
        clearLocalSession();
      } else {
        setUser(profile);
        setRole(storedRole);
        session.saveUser(profile);
      }
    } catch (err) {
      const status = err?.response?.status;
      const cached = session.getUser();
      if (status === 401 || status === 403 || !cached) {
        clearLocalSession();
      } else {
        // Server unreachable / 5xx: keep the user logged in with the saved profile.
        setUser(cached);
        setRole(session.getRole());
      }
    } finally {
      setIsLoading(false);
      hydrating.current = false;
    }
  }, [clearLocalSession]);

  useEffect(() => {
    hydrate();

    // Cross-tab sync: logout/login in another tab is mirrored here.
    const onStorage = (e) => {
      if (e.key !== session.KEYS.token) return;
      if (!e.newValue) {
        clearLocalSession();
        setIsLoading(false);
      } else if (e.oldValue !== e.newValue) {
        hydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [hydrate, clearLocalSession]);

  const login = useCallback(({ accessToken, user: userData, role: userRole }) => {
    session.save({ accessToken, user: userData, role: userRole });
    setUser(userData);
    setRole(userRole);
    setIsLoading(false);
    markSessionLogin(); // analytics: login time
  }, []);

  const logout = useCallback(
    async ({ redirectTo = "/login" } = {}) => {
      await endAnalyticsSession().catch(() => {});
      if (role === "counselor") await api.post(ENDPOINTS.counselor.sessionClose).catch(() => {});
      await api.post(ENDPOINTS.auth.logout).catch(() => {});
      clearLocalSession();
      if (typeof window !== "undefined") window.location.href = redirectTo;
    },
    [clearLocalSession, role]
  );

  const value = useMemo(
    () => ({
      user,
      role,
      permissions: user?.permissions || [],
      isAuthenticated: !!user,
      isLoading,
      dashboardPath: dashboardPathFor(role),
      hasPermission: (perm) => role === "admin" || (user?.permissions || []).includes(perm),
      login,
      logout,
      refresh: hydrate,
    }),
    [user, role, isLoading, login, logout, hydrate]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
