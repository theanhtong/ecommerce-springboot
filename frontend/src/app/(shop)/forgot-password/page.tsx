import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/template/auth-shell";
import { DemoForm } from "@/components/template/demo-form";
import { Button, Input } from "@/components/ui";

export const metadata: Metadata = { title: "Quên mật khẩu" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Quên mật khẩu"
      subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu."
      footer={
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          Quay lại đăng nhập
        </Link>
      }
    >
      <DemoForm className="gap-1" message="Bản mẫu: email đặt lại mật khẩu sẽ được gửi khi nối API">
        <Input label="Email" type="email" autoComplete="email" placeholder="ban@example.com" />
        <Button type="submit" block className="mt-2">
          Gửi liên kết
        </Button>
      </DemoForm>
    </AuthShell>
  );
}
