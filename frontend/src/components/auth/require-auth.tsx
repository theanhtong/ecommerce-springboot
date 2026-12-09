"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import type { Role } from "@/lib/api/types";
import { useAuth } from "@/providers/auth-provider";
import { isLoggingOut } from "./use-logout";

function Loading() {
  return (
    <div className="flex min-h-64 items-center justify-center text-ink-muted">
      <LoaderCircle aria-hidden className="size-6 animate-spin" />
      <span className="sr-only">Đang tải</span>
    </div>
  );
}

function Guard({ role, children, guest }: { role: Role; children: ReactNode; guest?: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = status === "authenticated" && user?.role === role;
  const hasGuestView = guest !== undefined;

  useEffect(() => {
    if (status === "guest") {
      if (!hasGuestView && !isLoggingOut()) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (status === "authenticated" && user && user.role !== role) router.replace(user.role === "ADMIN" ? "/admin" : "/");
  }, [status, user, role, pathname, router, hasGuestView]);

  if (status === "guest" && guest) return guest;
  return allowed ? children : <Loading />;
}

export function RequireAuth({ role, children, guest }: { role: Role; children: ReactNode; guest?: ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Guard role={role} guest={guest}>
        {children}
      </Guard>
    </Suspense>
  );
}
