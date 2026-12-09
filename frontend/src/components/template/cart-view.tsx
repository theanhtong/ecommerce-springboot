"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Badge, Button, Price, QuantityStepper, toast } from "@/components/ui";
import { MOCK_CART } from "@/lib/mock";
import { cn, formatVnd } from "@/lib/utils";
import { LineThumb } from "./line-thumb";

export function CartView() {
  const [lines, setLines] = useState(MOCK_CART);
  const purchasable = lines.filter((l) => l.status === "AVAILABLE");
  const subtotal = purchasable.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shipping = subtotal > 0 ? 30000 : 0;
  const totalQty = purchasable.reduce((s, l) => s + l.quantity, 0);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h1 className="text-h1 md:text-display">Giỏ hàng</h1>
        {lines.length > 0 && (
          <button
            type="button"
            onClick={() => setLines([])}
            className="shrink-0 cursor-pointer text-body-sm text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Xoá tất cả
          </button>
        )}
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-16">
          <p className="text-h2">Giỏ hàng đang trống.</p>
          <p className="text-ink-muted">Chọn vài món bạn thích rồi quay lại đây nhé.</p>
          <Link href="/" className="mt-2 inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <ul className="flex flex-col divide-y divide-line self-start rounded-md border border-line bg-surface shadow-card px-5">
            {lines.map((line) => {
              const unavailable = line.status !== "AVAILABLE";
              return (
                <li key={line.id} className="flex gap-4 py-5">
                  <LineThumb color={line.color} className={cn("w-24", unavailable && "opacity-50")} />
                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 flex-col gap-1">
                        <Link href={`/products/${line.slug}`} className="truncate font-semibold hover:underline">
                          {line.itemName}
                        </Link>
                        <span className="text-body-sm text-ink-muted">
                          {line.color} · {line.size}
                        </span>
                        {unavailable && (
                          <span>
                            <Badge tone="danger">Hết hàng</Badge>
                          </span>
                        )}
                      </div>
                      <Price value={line.unitPrice * line.quantity} size="sm" className={unavailable ? "text-ink-muted" : undefined} />
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-4">
                      <QuantityStepper
                        value={line.quantity}
                        max={Math.max(1, line.available)}
                        disabled={unavailable}
                        onChange={(q) => setLines((ls) => ls.map((l) => (l.id === line.id ? { ...l, quantity: q } : l)))}
                      />
                      <button
                        type="button"
                        aria-label={`Xoá ${line.itemName}`}
                        onClick={() => setLines((ls) => ls.filter((l) => l.id !== line.id))}
                        className="flex size-10 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
                      >
                        <Trash2 aria-hidden className="size-[18px]" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="flex flex-col gap-4 self-start rounded-md border border-line bg-surface p-6 shadow-card lg:sticky lg:top-24">
            <p className="text-label uppercase">Tóm tắt đơn hàng</p>
            <dl className="flex flex-col gap-3 text-body-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Tạm tính ({totalQty} sản phẩm)</dt>
                <dd className="tabular-nums">{formatVnd(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Phí giao hàng</dt>
                <dd className="tabular-nums">{formatVnd(shipping)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <dt className="text-body font-semibold">Tổng cộng</dt>
                <dd>
                  <Price value={subtotal + shipping} size="lg" />
                </dd>
              </div>
            </dl>
            {lines.some((l) => l.status !== "AVAILABLE") && (
              <p className="text-body-sm text-warning">Món hết hàng sẽ không được tính vào đơn.</p>
            )}
            <Link
              href="/checkout"
              aria-disabled={purchasable.length === 0}
              className={cn(
                "flex h-11 items-center justify-center rounded-sm bg-primary font-semibold text-on-primary",
                purchasable.length === 0 && "pointer-events-none opacity-45",
              )}
            >
              Thanh toán
            </Link>
            <Button variant="ghost" onClick={() => toast.info("Bản mẫu: chưa nối API")} className="self-center">
              Áp dụng mã giảm giá
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
