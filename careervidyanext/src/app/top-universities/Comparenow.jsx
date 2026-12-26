"use client";
// "Compare now": logged-in students go straight to the comparison; others
// sign up with the site-wide form first, then land on the comparison.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthDialog } from "@/features/auth";

const compareUrl = (unis) => {
  const ids = (unis || []).map((u) => u._id).filter(Boolean).join(",");
  return ids ? `/compare?ids=${ids}` : "/compare";
};

export default function Comparenow({ onClose, selectedUnis = [], isLoggedIn = false }) {
  const router = useRouter();
  const [mode, setMode] = useState("register");

  const goCompare = () => {
    router.push(compareUrl(selectedUnis));
    onClose?.();
  };

  useEffect(() => {
    if (isLoggedIn) goCompare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  if (isLoggedIn) return null;
  return <AuthDialog open mode={mode} onModeChange={setMode} onClose={() => onClose?.()} onDone={goCompare} />;
}
