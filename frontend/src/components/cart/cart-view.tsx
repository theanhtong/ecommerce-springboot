"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import { Badge, Button, confirm, Price, QuantityStepper, Thumb, toast } from "@/components/ui";
import { cartKey, patchCart, useCart, useClearCart, useRemoveCartItems, useUpdateCartItem, withQuantity } from "@/hooks/use-cart";
import { errorMessage } from "@/lib/api/messages";
import type { Cart, CartItem } from "@/lib/api/types";
import { cn, formatVnd } from "@/lib/utils";

const card = "rounded-md border border-line bg-surface shadow-card";

function LineImage({ line, dim }: { line: CartItem; dim: boolean }) {
  return (
    <Link href={`/products/${line.itemSlug}`} className={cn("block w-20 shrink-0 sm:w-24", dim && "opacity-50")}>
      <Thumb src={line.imageUrl} alt={line.itemName} className="w-full" />
    </Link>
  );
}

function LineStatus({ line }: { line: CartItem }) {
  if (line.status === "OUT_OF_STOCK") return <Badge tone="danger">Hết hàng</Badge>;
  if (line.status === "UNAVAILABLE") return <Badge tone="danger">Ngừng bán</Badge>;
  if (line.status === "INSUFFICIENT_STOCK") return <Badge tone="warning">Chỉ còn {line.availableQuantity}</Badge>;
  return null;
}

function CartLine({ line }: { line: CartItem }) {
  const queryClient = useQueryClient();
  const update = useUpdateCartItem();
  const remove = useRemoveCartItems();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const desired = useRef(line.quantity);
  const qty = line.quantity;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const changeQty = (next: number) => {
    desired.current = next;
    patchCart(queryClient, (cart) => withQuantity(cart, line.id, next));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      update.mutate(
        { id: line.id, quantity: next },
        {
          onSuccess: (cart) => {
            if (desired.current !== next || timer.current) {
              queryClient.setQueryData<Cart>(cartKey, withQuantity(cart, line.id, desired.current));
            }
          },
          onError: (err) => toast.error(errorMessage(err)),
        },
      );
    }, 300);
  };

  const onRemove = () => {
    if (timer.current) clearTimeout(timer.current);
    remove.mutateAsync([line.id]).catch((err) => toast.error(errorMessage(err)));
  };

  const blocked = line.status === "OUT_OF_STOCK" || line.status === "UNAVAILABLE";
  const max = Math.max(1, Math.min(999, line.status === "INSUFFICIENT_STOCK" ? Math.max(line.availableQuantity, line.quantity) : line.availableQuantity || 999));
  const unitPrice = line.unitPrice ?? 0;

  return (
    <li className="flex gap-4 py-5">
      <LineImage line={line} dim={!line.purchasable} />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <Link href={`/products/${line.itemSlug}`} className="truncate font-semibold hover:underline">
              {line.itemName}
            </Link>
            <span className="text-body-sm text-ink-muted">
              {line.color} · {line.size}
              {line.unitPrice !== null && <> · {formatVnd(unitPrice)}</>}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <LineStatus line={line} />
              {line.status === "INSUFFICIENT_STOCK" && line.availableQuantity > 0 && (
                <Button size="sm" variant="secondary" onClick={() => changeQty(line.availableQuantity)}>
                  Giảm về {line.availableQuantity}
                </Button>
              )}
            </span>
          </div>
          <Price value={unitPrice * qty} size="sm" className={line.purchasable ? undefined : "text-ink-muted line-through"} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-4">
          <QuantityStepper value={qty} max={max} disabled={blocked} onChange={changeQty} />
          <button
            type="button"
            aria-label={`Xoá ${line.itemName}`}
            onClick={onRemove}
            disabled={remove.isPending}
            className="flex size-10 items-center justify-center rounded-sm text-ink-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
          >
            <Trash2 aria-hidden className="size-[18px]" />
          </button>
        </div>
      </div>
    </li>
  );
}

function CartSkeleton() {
  return (
    <div aria-busy className="grid animate-pulse gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <div className={cn(card, "flex flex-col gap-5 p-5")}>
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="aspect-[3/4] w-24 bg-surface-muted" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-1/2 rounded-sm bg-surface-muted" />
              <div className="h-3 w-1/3 rounded-sm bg-surface-muted" />
            </div>
          </div>
        ))}
      </div>
      <div className={cn(card, "h-56")} />
    </div>
  );
}

export function CartView() {
  const { data: cart, isPending, isError, refetch } = useCart();
  const clear = useClearCart();
  const removeMany = useRemoveCartItems();

  const lines = cart?.items ?? [];
  const purchasable = lines.filter((l) => l.purchasable);
  const unpurchasable = lines.filter((l) => !l.purchasable);
  const purchasableQty = purchasable.reduce((s, l) => s + l.quantity, 0);

  const onClear = async () => {
    if (!(await confirm({ title: "Xoá tất cả sản phẩm?", description: "Giỏ hàng sẽ trống sau khi xoá.", confirmText: "Xoá tất cả", danger: true }))) return;
    clear.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h1 className="text-h1 md:text-display">Giỏ hàng</h1>
        {lines.length > 0 && (
          <Button size="sm" variant="secondary" onClick={onClear} disabled={clear.isPending}>
            Xoá tất cả
          </Button>
        )}
      </div>

      {isPending ? (
        <CartSkeleton />
      ) : isError ? (
        <div className={cn(card, "flex flex-col items-center gap-3 px-6 py-16 text-center")}>
          <p className="text-h2">Không tải được giỏ hàng.</p>
          <Button variant="secondary" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      ) : lines.length === 0 ? (
        <div className={cn(card, "flex flex-col items-center gap-3 px-6 py-16 text-center")}>
          <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ShoppingBag aria-hidden className="size-6" />
          </span>
          <p className="text-h2">Giỏ hàng đang trống.</p>
          <p className="text-ink-muted">Chọn vài món bạn thích rồi quay lại đây nhé.</p>
          <Link href="/" className="mt-2 inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <ul className={cn(card, "flex flex-col divide-y divide-line self-start px-5")}>
            {lines.map((line) => (
              <CartLine key={line.id} line={line} />
            ))}
          </ul>

          <aside className={cn(card, "flex flex-col gap-4 self-start p-6 lg:sticky lg:top-24")}>
            <p className="text-label uppercase">Tóm tắt đơn hàng</p>
            <dl className="flex flex-col gap-3 text-body-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Tạm tính ({purchasableQty} sản phẩm)</dt>
                <dd className="tabular-nums">{formatVnd(cart.purchasableSubtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Phí giao hàng</dt>
                <dd className="text-ink-muted">Tính ở bước thanh toán</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <dt className="text-body font-semibold">Tạm tính</dt>
                <dd>
                  <Price value={cart.purchasableSubtotal} size="lg" />
                </dd>
              </div>
            </dl>
            {unpurchasable.length > 0 && (
              <div className="flex flex-col items-start gap-2 text-body-sm text-ink-muted">
                <p>{unpurchasable.length} món không mua được sẽ không được tính vào đơn.</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => removeMany.mutate(unpurchasable.map((l) => l.id), { onError: (err) => toast.error(errorMessage(err)) })}
                  disabled={removeMany.isPending}
                >
                  Xoá các món này
                </Button>
              </div>
            )}
            <Link
              href="/checkout"
              aria-disabled={purchasable.length === 0}
              tabIndex={purchasable.length === 0 ? -1 : undefined}
              className={cn(
                "flex h-11 items-center justify-center rounded-sm bg-primary font-semibold text-on-primary hover:bg-primary-hover",
                purchasable.length === 0 && "pointer-events-none opacity-45",
              )}
            >
              Thanh toán
            </Link>
            <Link href="/" className="text-center text-body-sm text-ink-muted underline underline-offset-4 hover:text-ink">
              Tiếp tục mua sắm
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
