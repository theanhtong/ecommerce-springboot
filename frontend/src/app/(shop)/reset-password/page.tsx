import type { Metadata } from "next";
import { AuthShell } from "@/components/template/auth-shell";
import { DemoForm } from "@/components/template/demo-form";
import { Button, Input } from "@/components/ui";

export const metadata: Metadata = { title: "Đặt lại mật khẩu" };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Đặt lại mật khẩu" subtitle="Mật khẩu mới sẽ đăng xuất bạn khỏi mọi thiết bị khác.">
      <DemoForm className="gap-1">
        <Input label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có chữ và số" />
        <Input label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
        <Button type="submit" block className="mt-2">
          Cập nhật mật khẩu
        </Button>
      </DemoForm>
    </AuthShell>
  );
}
