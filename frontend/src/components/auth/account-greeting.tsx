"use client";

import { useState } from "react";
import { Button, toast } from "@/components/ui";
import { resendVerification } from "@/lib/api/auth";
import { errorMessage } from "@/lib/api/messages";
import { useAuth } from "@/providers/auth-provider";

export function AccountGreeting() {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  if (!user) return null;

  const resend = async () => {
    setSending(true);
    try {
      await resendVerification(user.email);
      toast.success("Đã gửi lại email xác thực", { description: user.email });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mb-8 flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-label uppercase text-ink-muted">Tài khoản</p>
        <h1 className="text-h1">Xin chào, {user.fullName}</h1>
      </div>
      {!user.emailVerified && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <p className="text-body-sm text-ink-muted">
            Email <span className="font-semibold">{user.email}</span> chưa được xác thực. Hãy mở liên kết trong email chúng tôi đã gửi.
          </p>
          <Button size="sm" variant="secondary" loading={sending} onClick={resend} className="shrink-0">
            Gửi lại email
          </Button>
        </div>
      )}
    </div>
  );
}
