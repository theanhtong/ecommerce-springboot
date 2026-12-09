import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPING" | "DELIVERED" | "CANCELLED" | "RETURNED";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "REFUNDED";

const statusMap: Record<OrderStatus | PaymentStatus, [Tone, string]> = {
  PENDING: ["warning", "Chờ xác nhận"],
  CONFIRMED: ["info", "Đã xác nhận"],
  SHIPPING: ["info", "Đang giao"],
  DELIVERED: ["success", "Đã giao"],
  CANCELLED: ["danger", "Đã huỷ"],
  RETURNED: ["neutral", "Đã trả hàng"],
  UNPAID: ["warning", "Chưa thanh toán"],
  PAID: ["success", "Đã thanh toán"],
  FAILED: ["danger", "Thanh toán lỗi"],
  REFUNDED: ["neutral", "Đã hoàn tiền"],
};

const texts: Record<Tone, string> = {
  neutral: "text-ink-muted",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};

const tones: Record<Tone, string> = {
  neutral: "bg-surface-muted text-ink",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

export interface BadgeProps {
  tone?: Tone;
  status?: OrderStatus | PaymentStatus;
  variant?: "text" | "solid";
  className?: string;
  children?: ReactNode;
}

export function Badge({ tone, status, variant = "text", className, children }: BadgeProps) {
  const mapped = status ? statusMap[status] : undefined;
  const resolvedTone = tone ?? mapped?.[0] ?? "neutral";
  if (variant === "text") {
    return <span className={cn("shrink-0 whitespace-nowrap text-body-sm font-semibold", texts[resolvedTone], className)}>{children ?? mapped?.[1] ?? status}</span>;
  }
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-sm px-2 text-label tracking-wide",
        tones[resolvedTone],
        className,
      )}
    >
      {children ?? mapped?.[1] ?? status}
    </span>
  );
}
