"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { Button, toast } from "@/components/ui";
import { resendVerification, verifyEmail } from "@/lib/api/auth";
import { errorMessage } from "@/lib/api/messages";
import { useAuth } from "@/providers/auth-provider";

const inflight = new Map<string, Promise<void>>();

function verifyOnce(token: string) {
  let p = inflight.get(token);
  if (!p) {
    p = verifyEmail(token);
    inflight.set(token, p);
  }
  return p;
}

type State = { kind: "loading" } | { kind: "success" } | { kind: "error"; message: string };

export function VerifyEmailStatus() {
  const token = useSearchParams().get("token");
  const { status, user } = useAuth();
  const [state, setState] = useState<State>(token ? { kind: "loading" } : { kind: "error", message: "Liên kết xác thực không hợp lệ hoặc đã hết hạn." });
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyOnce(token)
      .then(() => active && setState({ kind: "success" }))
      .catch((err) => active && setState({ kind: "error", message: errorMessage(err) }));
    return () => {
      active = false;
    };
  }, [token]);

  const resend = async () => {
    setResending(true);
    try {
      if (user) await resendVerification(user.email);
      toast.success("Đã gửi lại email xác thực");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  if (state.kind === "loading") {
    return (
      <div className="flex items-center gap-3 text-ink-muted">
        <LoaderCircle aria-hidden className="size-5 animate-spin" />
        Đang xác thực email…
      </div>
    );
  }

  if (state.kind === "success") {
    return (
      <div className="flex flex-col items-start gap-4">
        <CircleCheck aria-hidden strokeWidth={1.5} className="size-12 text-success" />
        <div className="flex flex-col gap-1">
          <p className="text-h2">Email đã được xác thực</p>
          <p className="text-ink-muted">
            {status === "authenticated" && user ? `Bạn đã được đăng nhập với tài khoản ${user.email}.` : "Tài khoản của bạn đã sẵn sàng để đặt hàng."}
          </p>
        </div>
        <Link href="/" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
          Bắt đầu mua sắm
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-4">
      <CircleAlert aria-hidden strokeWidth={1.5} className="size-12 text-danger" />
      <div className="flex flex-col gap-1">
        <p className="text-h2">Không xác thực được</p>
        <p className="text-ink-muted">{state.message}</p>
      </div>
      {status === "authenticated" && user && !user.emailVerified ? (
        <Button onClick={resend} loading={resending}>
          Gửi lại email xác thực
        </Button>
      ) : status === "guest" ? (
        <p className="text-body-sm text-ink-muted">
          Thử{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
            đăng nhập
          </Link>
          : nếu tài khoản chưa kích hoạt, trang đăng nhập sẽ có nút gửi lại email xác thực.
        </p>
      ) : null}
    </div>
  );
}
