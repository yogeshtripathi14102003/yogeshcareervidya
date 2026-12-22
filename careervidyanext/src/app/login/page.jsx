// Login page: the shared student/admin OTP form (features/auth).
import { Suspense } from "react";
import { AuthPage } from "@/features/auth";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthPage initialMode="login" />
    </Suspense>
  );
}
