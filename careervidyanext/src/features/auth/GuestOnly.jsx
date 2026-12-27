"use client";
// Sign-up calls to action ("Apply Now", "Enroll Now") are only for visitors
// who are not logged in. While the session is still being restored after a
// refresh the buttons keep their place but stay invisible, so they never flash
// for a logged-in user and never push the page around for a guest.
//   const isGuest = useIsGuest();
//   <GuestOnly><button>Apply Now</button></GuestOnly>
import { useAuth } from "@/context/AuthContext.jsx";

export function useIsGuest() {
  const { isAuthenticated, isLoading } = useAuth();
  return !isLoading && !isAuthenticated;
}

export default function GuestOnly({ children, fallback = null }) {
  const { isAuthenticated, isLoading } = useAuth();
  // Still loading: keep the place but show nothing (display: contents adds no box;
  // visibility is inherited), so guests see no jump when it appears and a
  // logged-in visitor never sees the button.
  if (isLoading) {
    return (
      <div style={{ display: "contents", visibility: "hidden" }} aria-hidden="true">
        {children}
      </div>
    );
  }
  return isAuthenticated ? fallback : children;
}
