"use client";
// Mounts the one AuthDialog for the whole site and exposes openAuth().
//
//   const { openAuth } = useAuthDialog();
//   <button onClick={() => openAuth()}>Login</button>                        // register tab
//   openAuth({ mode: "login" })                                                // login tab
//   openAuth({ defaults: { course: "MBA" }, onSuccess: ({ role }) => apply() }) // stay on page
//
// Without onSuccess the student is sent to their dashboard after verifying.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { dashboardPathFor } from "@/lib/auth/session.js";
import AuthDialog from "./components/AuthDialog.jsx";

const AuthDialogContext = createContext(null);

export function AuthDialogProvider({ children }) {
  const [state, setState] = useState({ open: false, mode: "register", defaults: undefined });
  const onSuccessRef = useRef(null);

  const openAuth = useCallback(({ mode = "register", defaults, onSuccess } = {}) => {
    onSuccessRef.current = onSuccess || null;
    setState({ open: true, mode, defaults });
  }, []);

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
      <AuthDialog
        open={state.open}
        mode={state.mode}
        defaults={state.defaults}
        onModeChange={setMode}
        onClose={closeAuth}
        onDone={handleDone}
      />
    </AuthDialogContext.Provider>
  );
}

export function useAuthDialog() {
  const ctx = useContext(AuthDialogContext);
  if (!ctx) throw new Error("useAuthDialog must be used inside <AuthDialogProvider>");
  return ctx;
}
