"use client";
// "Apply now" popup on the WP landing page: the site-wide sign-up form.
import { useState } from "react";
import { AuthDialog } from "@/features/auth";

export default function Applynow({ onClose }) {
  const [mode, setMode] = useState("register");
  return <AuthDialog open mode={mode} onModeChange={setMode} onClose={() => onClose?.()} onDone={() => onClose?.()} />;
}
