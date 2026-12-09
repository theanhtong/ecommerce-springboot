import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { AuthShell } from "@/components/template/auth-shell";
import { DemoButton } from "@/components/template/demo-form";

export const metadata: Metadata = { title: "Xác thực email" };

export default function VerifyEmailPage() {
  return (
    <AuthShell title="Xác thực email">
      <div className="flex flex-col items-start gap-4">
        <CircleCheck aria-hidden strokeWidth={1.5} className="size-12 text-success" />
        <div className="flex flex-col gap-1">
          <p className="text-h2">Email đã được xác thực</p>
          <p className="text-ink-muted">Tài khoản của bạn đã sẵn sàng để đặt hàng.</p>
        </div>
        <Link href="/" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
          Bắt đầu mua sắm
        </Link>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-6">
        <p className="text-body-sm text-ink-muted">Liên kết hết hạn hoặc không nhận được email?</p>
        <DemoButton message="Bản mẫu: email xác thực sẽ được gửi lại khi nối API" className="w-fit text-body-sm font-semibold underline underline-offset-4">
          Gửi lại email xác thực
        </DemoButton>
      </div>
    </AuthShell>
  );
}
