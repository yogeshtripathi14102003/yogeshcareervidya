// Sign-up page: the same form as the site-wide popup (features/auth).
import { Suspense } from "react";
import { AuthPage } from "@/features/auth";

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <AuthPage initialMode="register" />
    </Suspense>
  );
}
