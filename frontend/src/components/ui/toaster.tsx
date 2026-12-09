"use client";

import type { CSSProperties } from "react";
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X } from "lucide-react";
import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

const vars = {
  "--normal-bg": "var(--surface)",
  "--normal-border": "var(--line)",
  "--normal-text": "var(--ink)",
  "--border-radius": "var(--radius-md)",
  "--width": "360px",
} as CSSProperties;

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      position="bottom-right"
      theme="light"
      gap={10}
      duration={4000}
      style={vars}
      icons={{
        success: <CircleCheck className="size-[18px] text-success" />,
        info: <Info className="size-[18px] text-info" />,
        warning: <TriangleAlert className="size-[18px] text-warning" />,
        error: <CircleAlert className="size-[18px] text-danger" />,
        loading: <LoaderCircle className="size-[18px] animate-spin text-ink-muted" />,
        close: <X className="size-3.5" />,
      }}
      toastOptions={{
        classNames: {
          toast: "font-sans! shadow-card! items-start! gap-3!",
          title: "text-[15px]! font-semibold! leading-[22px]!",
          description: "text-body-sm! text-ink-muted!",
          icon: "mt-0.5!",
          actionButton: "bg-primary! text-on-primary! rounded-sm! font-semibold! cursor-pointer!",
          cancelButton: "bg-surface-muted! text-ink! rounded-sm! cursor-pointer!",
          closeButton: "border-line! bg-surface! text-ink-muted! cursor-pointer!",
        },
      }}
      {...props}
    />
  );
}

export { toast } from "sonner";
