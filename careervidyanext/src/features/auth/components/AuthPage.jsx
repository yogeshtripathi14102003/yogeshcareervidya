"use client";
// Full-page sign-up / login (the /login and /signup routes). Same card as the popup.
//   ?redirect=/some/page   where to go after login (same-site paths only)
//   ?reason=inactivity     shows "logged out for inactivity"
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { dashboardPathFor } from "@/lib/auth/session.js";
import { AuthCard } from "./AuthDialog.jsx";

// Only same-site paths: "/x" yes, "//evil.com" or "/\evil.com" no.
const safeRedirect = (p) => (typeof p === "string" && /^\/(?![/\\])/.test(p) ? p : null);

export default function AuthPage({ initialMode = "login" }) {
  const params = useSearchParams();
  const [mode, setMode] = useState(initialMode);
  const notice = params.get("reason") === "inactivity" ? "You were logged out after a period of inactivity. Please log in again." : null;

  const onDone = ({ role }) => {
    window.location.href = safeRedirect(params.get("redirect")) || dashboardPathFor(role);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center p-3 sm:p-6" style={{ background: "var(--cv-grad-hero)" }}>
      <div className="flex w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <AuthCard mode={mode} onModeChange={setMode} onDone={onDone} notice={notice} />
      </div>
    </main>
  );
}
