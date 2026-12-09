"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { resetPassword } from "@/lib/api/auth";
import { setSession } from "@/lib/api/client";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import { FormAlert } from "./auth-shell";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <div className="flex flex-col items-start gap-4">
        <FormAlert>Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.</FormAlert>
        <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
          Yêu cầu liên kết mới
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col items-start gap-4">
        <CircleCheck aria-hidden strokeWidth={1.5} className="size-12 text-success" />
        <div className="flex flex-col gap-1">
          <p className="text-h2">Đã đổi mật khẩu</p>
          <p className="text-ink-muted">Bạn đã được đăng xuất khỏi mọi thiết bị. Hãy đăng nhập lại bằng mật khẩu mới.</p>
        </div>
        <Link href="/login" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
          Đăng nhập
        </Link>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("newPassword") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    const local: Record<string, string> = {};
    if (password.length < 8 || password.length > 72) local.newPassword = "Mật khẩu mới cần từ 8 đến 72 ký tự.";
    if (confirm !== password) local.confirm = "Mật khẩu nhập lại không khớp.";
    setErrors(local);
    setAlert(null);
    if (Object.keys(local).length) return;

    setPending(true);
    try {
      await resetPassword(token, password);
      setSession(null);
      setDone(true);
    } catch (err) {
      setErrors(fieldErrors(err));
      setAlert(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
      {alert && (
        <div className="mb-4 flex flex-col items-start gap-2">
          <FormAlert>{alert}</FormAlert>
          <Link href="/forgot-password" className="text-body-sm font-semibold underline underline-offset-4">
            Yêu cầu liên kết mới
          </Link>
        </div>
      )}
      <Input name="newPassword" label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Từ 8 đến 72 ký tự" maxLength={72} error={errors.newPassword} />
      <Input name="confirm" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" maxLength={72} error={errors.confirm} />
      <Button type="submit" block loading={pending} className="mt-2">
        Cập nhật mật khẩu
      </Button>
    </form>
  );
}
