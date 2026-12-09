"use client";

import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { EMAIL_RE, forgotPassword } from "@/lib/api/auth";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import { FormAlert } from "./auth-shell";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [alert, setAlert] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setAlert(null);
    if (!email) return setError("Vui lòng nhập email.");
    if (!EMAIL_RE.test(email)) return setError("Email không hợp lệ.");
    setError(undefined);
    setPending(true);
    try {
      await forgotPassword(email);
      setSentTo(email);
    } catch (err) {
      setError(fieldErrors(err).email);
      setAlert(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  if (sentTo) {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
          <MailCheck aria-hidden className="size-6" />
        </span>
        <p className="text-ink-muted">
          Nếu <span className="font-semibold text-ink">{sentTo}</span> đã được đăng ký, bạn sẽ nhận được email kèm liên kết đặt lại mật khẩu trong vài phút. Nhớ kiểm tra cả thư mục spam.
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="text-body-sm font-semibold underline underline-offset-4">
          Gửi lại với email khác
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
      {alert && (
        <div className="mb-4">
          <FormAlert>{alert}</FormAlert>
        </div>
      )}
      <Input name="email" label="Email" type="email" autoComplete="email" placeholder="ban@example.com" error={error} />
      <Button type="submit" block loading={pending} className="mt-2">
        Gửi liên kết
      </Button>
    </form>
  );
}
