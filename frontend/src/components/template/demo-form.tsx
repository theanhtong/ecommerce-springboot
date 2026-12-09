"use client";

import type { FormEvent, ReactNode } from "react";
import { toast } from "@/components/ui";
import { cn } from "@/lib/utils";

export function DemoForm({
  children,
  className,
  message = "Bản mẫu: chưa nối API",
}: {
  children: ReactNode;
  className?: string;
  message?: string;
}) {
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    toast.info(message);
  };
  return (
    <form onSubmit={onSubmit} noValidate className={cn("flex flex-col", className)}>
      {children}
    </form>
  );
}

export function DemoButton({ children, className, message = "Bản mẫu: chưa nối API" }: { children: ReactNode; className?: string; message?: string }) {
  return (
    <button type="button" onClick={() => toast.info(message)} className={className}>
      {children}
    </button>
  );
}
