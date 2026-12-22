"use client";
// Sign-up calls to action ("Apply Now", "Enroll Now") are only for visitors
// who are not logged in. While the session is still being restored after a
// refresh we treat the visitor as logged in, so the buttons never flash.
//   const isGuest = useIsGuest();
//   <GuestOnly><button>Apply Now</button></GuestOnly>
import { useAuth } from "@/context/AuthContext.jsx";

export function useIsGuest() {
  const { isAuthenticated, isLoading } = useAuth();
  return !isLoading && !isAuthenticated;
}

export default function GuestOnly({ children, fallback = null }) {
  return useIsGuest() ? children : fallback;
}
