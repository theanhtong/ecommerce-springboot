import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyEmailStatus } from "@/components/auth/verify-email-status";

export const metadata: Metadata = { title: "Xác thực email", robots: { index: false } };

export default function VerifyEmailPage() {
  return (
    <AuthShell title="Xác thực email">
      <Suspense>
        <VerifyEmailStatus />
      </Suspense>
    </AuthShell>
  );
}
