"use client";
// "Apply now" / "Get details" buttons: a logged-in student goes to their
// dashboard; anyone else gets the site-wide sign-up form first.
//   const apply = useApplyAction();   <button onClick={apply}>Apply</button>
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "./AuthDialogProvider.jsx";

/** defaults: values to pre-fill in the sign-up form, e.g. { university: id }. */
export function useApplyAction({ mode = "register", defaults } = {}) {
  const { isAuthenticated, isLoading, dashboardPath } = useAuth();
  const { openAuth } = useAuthDialog();
  const router = useRouter();

  return useCallback(() => {
    if (isLoading) return;
    if (isAuthenticated) router.push(dashboardPath || "/user");
    else openAuth({ mode, defaults });
  }, [isAuthenticated, isLoading, dashboardPath, openAuth, router, mode, defaults]);
}
