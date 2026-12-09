"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { EMAIL_RE, PHONE_RE, register } from "@/lib/api/auth";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import { FormAlert } from "./auth-shell";

export function RegisterForm() {
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [doneEmail, setDoneEmail] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fullName = String(data.get("fullName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").replace(/\s/g, "");
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    const local: Record<string, string> = {};
    if (!fullName) local.fullName = "Vui lòng nhập họ tên.";
    if (!email) local.email = "Vui lòng nhập email.";
    else if (!EMAIL_RE.test(email)) local.email = "Email không hợp lệ.";
    if (phone && !PHONE_RE.test(phone)) local.phone = "Số điện thoại không hợp lệ.";
    if (password.length < 8 || password.length > 72) local.password = "Mật khẩu cần từ 8 đến 72 ký tự.";
    if (confirm !== password) local.confirm = "Mật khẩu nhập lại không khớp.";
    setErrors(local);
    setAlert(null);
    if (Object.keys(local).length) return;

    setPending(true);
    try {
      await register({ fullName, email, password, phone: phone || undefined });
      setDoneEmail(email);
    } catch (err) {
      const fields = fieldErrors(err);
      const message = errorMessage(err);
      if (message === "Email này đã được đăng ký.") fields.email = message;
      else setAlert(message);
      setErrors(fields);
    } finally {
      setPending(false);
    }
  };

  if (doneEmail) {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
          <MailCheck aria-hidden className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-h2">Kiểm tra hộp thư của bạn</p>
          <p className="text-ink-muted">
            Chúng tôi đã gửi liên kết xác thực đến <span className="font-semibold text-ink">{doneEmail}</span>. Bạn có thể đăng nhập ngay, nhưng
            nên xác thực email để nhận thông báo đơn hàng.
          </p>
        </div>
        <Link href="/login" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
          Đăng nhập
        </Link>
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
      <Input name="fullName" label="Họ và tên" autoComplete="name" placeholder="Nguyễn Văn A" maxLength={100} error={errors.fullName} />
      <Input name="email" label="Email" type="email" autoComplete="email" placeholder="ban@example.com" maxLength={255} error={errors.email} />
      <Input name="phone" label="Số điện thoại" type="tel" autoComplete="tel" placeholder="0912345678" hint="Không bắt buộc" error={errors.phone} />
      <Input name="password" label="Mật khẩu" type="password" autoComplete="new-password" hint="Từ 8 đến 72 ký tự" maxLength={72} error={errors.password} />
      <Input name="confirm" label="Nhập lại mật khẩu" type="password" autoComplete="new-password" maxLength={72} error={errors.confirm} />
      <Button type="submit" block loading={pending} className="mt-2">
        Đăng ký
      </Button>
    </form>
  );
}
