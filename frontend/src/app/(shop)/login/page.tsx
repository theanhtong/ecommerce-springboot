import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/template/auth-shell";
import { DemoForm } from "@/components/template/demo-form";
import { Button, Input } from "@/components/ui";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Đăng nhập"
      subtitle="Theo dõi đơn hàng và thanh toán nhanh hơn."
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-ink underline underline-offset-4">
            Đăng ký
          </Link>
        </>
      }
    >
      <DemoForm className="gap-1">
        <Input label="Email" type="email" autoComplete="email" placeholder="ban@example.com" />
        <Input label="Mật khẩu" type="password" autoComplete="current-password" />
        <div className="-mt-2 mb-4 flex justify-end">
          <Link href="/forgot-password" className="text-body-sm underline underline-offset-4">
            Quên mật khẩu?
          </Link>
        </div>
        <Button type="submit" block>
          Đăng nhập
        </Button>
      </DemoForm>
    </AuthShell>
  );
}
