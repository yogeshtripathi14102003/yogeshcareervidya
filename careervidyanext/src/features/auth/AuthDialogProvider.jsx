"use client";
// Mounts the one AuthDialog for the whole site and exposes openAuth().
//
//   const { openAuth } = useAuthDialog();
//   <button onClick={() => openAuth()}>Login</button>                        // register tab
//   openAuth({ mode: "login" })                                                // login tab
//   openAuth({ defaults: { course: "MBA" }, onSuccess: ({ role }) => apply() }) // stay on page
//
// Without onSuccess the student is sent to their dashboard after verifying.
// Already logged in? The form never opens: onSuccess runs at once, or (without one)
// the user goes to their dashboard. A click made while the login state is still
// loading waits for it instead of flashing the form.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext.jsx";
import { dashboardPathFor } from "@/lib/auth/session.js";
import dynamic from "next/dynamic";

// The dialog (forms, validation) is downloaded only when someone first opens it,
// so ordinary page views don't pay for it.
const AuthDialog = dynamic(() => import("./components/AuthDialog.jsx"), { ssr: false });

const AuthDialogContext = createContext(null);

export function AuthDialogProvider({ children }) {
  const [state, setState] = useState({ open: false, mode: "register", defaults: undefined });
  const [used, setUsed] = useState(false); // mount the dialog after its first open
  const onSuccessRef = useRef(null);

  const { isAuthenticated, isLoading, role, user } = useAuth();
  const authRef = useRef({ isAuthenticated, isLoading, role, user });
  authRef.current = { isAuthenticated, isLoading, role, user };
  const pendingRef = useRef(null);

  const openAuth = useCallback((opts = {}) => {
    const { mode = "register", defaults, onSuccess } = opts;
    const auth = authRef.current;
    if (auth.isLoading) {
      pendingRef.current = opts; // decide once we know if they are logged in
      return;
    }
    if (auth.isAuthenticated) {
      if (onSuccess) onSuccess({ role: auth.role, user: auth.user, alreadyLoggedIn: true });
      else window.location.href = dashboardPathFor(auth.role);
      return;
    }
    onSuccessRef.current = onSuccess || null;
    setUsed(true);
    setState({ open: true, mode, defaults });
  }, []);

  // a click that came in while the login state was loading
  useEffect(() => {
    if (isLoading || !pendingRef.current) return;
    const opts = pendingRef.current;
    pendingRef.current = null;
    openAuth(opts);
  }, [isLoading, openAuth]);

  const closeAuth = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const setMode = useCallback((mode) => setState((s) => ({ ...s, mode })), []);

  const handleDone = useCallback(
    (result) => {
      closeAuth();
      if (onSuccessRef.current) onSuccessRef.current(result);
      else window.location.href = dashboardPathFor(result?.role);
    },
    [closeAuth]
  );

  const value = useMemo(() => ({ openAuth, closeAuth }), [openAuth, closeAuth]);

  return (
    <AuthDialogContext.Provider value={value}>
      {children}
      {used && <AuthDialog
        open={state.open}
        mode={state.mode}
        defaults={state.defaults}
        onModeChange={setMode}
        onClose={closeAuth}
        onDone={handleDone}
      />}
    </AuthDialogContext.Provider>
  );
}

export function useAuthDialog() {
  const ctx = useContext(AuthDialogContext);
  if (!ctx) throw new Error("useAuthDialog must be used inside <AuthDialogProvider>");
  return ctx;
}
