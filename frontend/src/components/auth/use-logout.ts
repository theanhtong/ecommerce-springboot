"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui";
import { useAuth } from "@/providers/auth-provider";

let loggingOut = false;

export function isLoggingOut() {
  return loggingOut;
}

export function useLogout() {
  const { logout } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    loggingOut = true;
    try {
      await logout();
    } catch {
      // session is cleared locally even if the request fails
    } finally {
      router.replace("/");
      toast.success("Đã đăng xuất");
      setPending(false);
      setTimeout(() => {
        loggingOut = false;
      }, 1000);
    }
  };

  return { logout: run, pending };
}
