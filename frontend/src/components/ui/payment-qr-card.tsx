"use client";

import { useEffect, useState } from "react";
import { Check, CircleCheck, Clock, Copy, LoaderCircle } from "lucide-react";
import { cn, formatVnd } from "@/lib/utils";
import { Button } from "./button";

export interface PaymentQrCardProps {
  orderCode: string;
  amount: number;
  paidAmount?: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferContent: string;
  qrUrl?: string | null;
  expiresAt?: string | null;
  status?: "UNPAID" | "PAID";
  onDone?: () => void;
}

function useSecondsLeft(expiresAt?: string | null): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!expiresAt) return;
    const target = new Date(expiresAt).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  return expiresAt ? left : null;
}

function CopyRow({ label, value, copy, strong }: { label: string; value: string; copy?: string; strong?: boolean }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copy ?? value);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="grid h-12 grid-cols-[minmax(0,1fr)_32px] items-center gap-2 border-b border-line last:border-b-0">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[12px] leading-4 text-ink-muted">{label}</span>
        <span title={value} className={cn("truncate leading-[22px] tabular-nums", strong && "font-semibold")}>
          {value}
        </span>
      </div>
      {copy !== undefined ? (
        <button
          type="button"
          onClick={onCopy}
          aria-label={copied ? `Đã chép ${label}` : `Chép ${label}`}
          title={copied ? "Đã chép" : "Chép"}
          className={cn(
            "flex size-8 cursor-pointer items-center justify-center rounded-sm hover:bg-surface-muted",
            copied ? "text-success" : "text-ink-muted hover:text-ink",
          )}
        >
          {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}

const QR_CELLS = (() => {
  const cells: Array<[number, number]> = [];
  let seed = 7;
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      seed = (seed * 9301 + 49297) % 233280;
      if (!finder && seed / 233280 > 0.52) cells.push([x, y]);
    }
  }
  return cells;
})();

function QrPlaceholder() {
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={fx} y={fy} width={7} height={7} fill="#111111" />
      <rect x={fx + 1} y={fy + 1} width={5} height={5} fill="#ffffff" />
      <rect x={fx + 2} y={fy + 2} width={3} height={3} fill="#111111" />
    </g>
  );
  return (
    <svg viewBox="-1 -1 23 23" role="img" aria-label="Mã QR mẫu" className="size-full">
      <rect x={-1} y={-1} width={23} height={23} fill="#ffffff" />
      {QR_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111111" />
      ))}
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
    </svg>
  );
}

export function PaymentQrCard({
  orderCode,
  amount,
  paidAmount = 0,
  bankName,
  accountNumber,
  accountName,
  transferContent,
  qrUrl,
  expiresAt,
  status = "UNPAID",
  onDone,
}: PaymentQrCardProps) {
  const left = useSecondsLeft(status === "PAID" ? null : expiresAt);

  if (status === "PAID") {
    return (
      <div className="flex w-full max-w-xl flex-col gap-4 rounded-md border border-line bg-surface shadow-card p-6">
        <CircleCheck aria-hidden strokeWidth={1.5} className="size-12 text-success" />
        <div className="flex flex-col gap-1">
          <p className="text-h2">Thanh toán thành công</p>
          <p className="text-body-sm text-ink-muted">
            Đơn {orderCode} đã nhận {formatVnd(amount)}. Shop sẽ xác nhận và giao hàng sớm.
          </p>
        </div>
        {onDone && (
          <Button onClick={onDone} className="w-fit">
            Xem đơn hàng
          </Button>
        )}
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const mm =
    left === null
      ? "--:--"
      : left >= 3600
        ? `${Math.floor(left / 3600)}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`
        : `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
  const expired = left === 0;

  return (
    <div className="@container flex w-full max-w-xl flex-col gap-5 rounded-md border border-line bg-surface shadow-card p-6">
      <div className="flex h-8 items-center justify-between gap-4">
        <p className="truncate text-h2">Quét mã để thanh toán</p>
        <span
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap text-body-sm font-semibold tabular-nums",
            left !== null && left < 120 ? "text-danger" : "text-ink-muted",
          )}
        >
          <Clock aria-hidden className="size-4" />
          {expired ? "Đã hết hạn" : `Còn ${mm}`}
        </span>
      </div>
      <div className="grid gap-5 @sm:grid-cols-[192px_minmax(0,1fr)] @sm:items-center">
        <div className="size-48 shrink-0 border border-line bg-white p-2">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt="Mã QR chuyển khoản" className="size-full" />
          ) : (
            <QrPlaceholder />
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <CopyRow label="Ngân hàng" value={bankName} />
          <CopyRow label="Số tài khoản" value={accountNumber} copy={accountNumber} />
          <CopyRow label="Chủ tài khoản" value={accountName} />
          <CopyRow label="Số tiền" value={formatVnd(amount)} copy={String(amount)} strong />
          <CopyRow label="Nội dung" value={transferContent} copy={transferContent} strong />
        </div>
      </div>
      {paidAmount > 0 && (
        <p className="text-body-sm text-warning">
          Đã nhận {formatVnd(paidAmount)}. Vui lòng chuyển thêm {formatVnd(amount)} với cùng
          nội dung.
        </p>
      )}
      <p className="flex items-center gap-2 text-body-sm text-ink-muted">
        <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />
        <span className="truncate">Đang chờ thanh toán, trang sẽ tự cập nhật khi nhận được tiền.</span>
      </p>
    </div>
  );
}
