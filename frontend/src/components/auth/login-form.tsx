"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { EMAIL_RE, login, safeNext } from "@/lib/api/auth";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import { useAuth } from "@/providers/auth-provider";
import { isApiError } from "@/lib/api/errors";
import { FormAlert } from "./auth-shell";
import { ResendVerificationButton } from "./resend-verification-button";

export function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { status, user } = useAuth();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated" && user && !pending) {
      router.replace(safeNext(next, user.role === "ADMIN" ? "/admin" : "/"));
    }
  }, [status, user, next, pending, router]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const local: Record<string, string> = {};
    if (!email) local.email = "Vui lòng nhập email.";
    else if (!EMAIL_RE.test(email)) local.email = "Email không hợp lệ.";
    if (!password) local.password = "Vui lòng nhập mật khẩu.";
    setErrors(local);
    setAlert(null);
    setUnverified(null);
    if (Object.keys(local).length) return;

    setPending(true);
    try {
      const session = await login(email, password);
      router.replace(safeNext(next, session.user.role === "ADMIN" ? "/admin" : "/"));
    } catch (err) {
      setErrors(fieldErrors(err));
      setAlert(errorMessage(err));
      if (isApiError(err) && err.message === "Please verify your email before logging in") setUnverified(email);
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
      {alert && (
        <div className="mb-4 flex flex-col items-start gap-3">
          <FormAlert>{alert}</FormAlert>
          {unverified && <ResendVerificationButton email={unverified} />}
        </div>
      )}
      <Input name="email" label="Email" type="email" autoComplete="email" placeholder="ban@example.com" error={errors.email} />
      <Input name="password" label="Mật khẩu" type="password" autoComplete="current-password" error={errors.password} />
      <div className="-mt-2 mb-4 flex justify-end">
        <Link href="/forgot-password" className="text-body-sm underline underline-offset-4">
          Quên mật khẩu?
        </Link>
      </div>
      <Button type="submit" block loading={pending}>
        Đăng nhập
      </Button>
    </form>
  );
}
