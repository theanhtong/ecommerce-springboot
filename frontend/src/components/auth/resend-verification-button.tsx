"use client";

import { useState } from "react";
import { Button, toast } from "@/components/ui";
import { resendVerification } from "@/lib/api/auth";
import { errorMessage } from "@/lib/api/messages";

export function ResendVerificationButton({ email, className }: { email: string; className?: string }) {
  const [sending, setSending] = useState(false);
  const resend = async () => {
    setSending(true);
    try {
      await resendVerification(email);
      toast.success("Đã gửi lại email xác thực", { description: `Kiểm tra hộp thư ${email}, cả mục Spam.` });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };
  return (
    <Button type="button" size="sm" variant="secondary" loading={sending} onClick={resend} className={className}>
      Gửi lại email xác thực
    </Button>
  );
}
