import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/template/auth-shell";
import { DemoForm } from "@/components/template/demo-form";
import { Button, Input } from "@/components/ui";

export const metadata: Metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Tạo tài khoản"
      subtitle="Chúng tôi sẽ gửi email để xác thực tài khoản."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
            Đăng nhập
          </Link>
        </>
      }
    >
      <DemoForm className="gap-1">
        <Input label="Họ và tên" autoComplete="name" placeholder="Nguyễn Văn A" />
        <Input label="Email" type="email" autoComplete="email" placeholder="ban@example.com" />
        <Input label="Số điện thoại" type="tel" autoComplete="tel" placeholder="0912345678" hint="Không bắt buộc" />
        <Input label="Mật khẩu" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có chữ và số" />
        <Input label="Nhập lại mật khẩu" type="password" autoComplete="new-password" />
        <Button type="submit" block className="mt-2">
          Đăng ký
        </Button>
      </DemoForm>
    </AuthShell>
  );
}
