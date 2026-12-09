"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Price, RadioCard, Textarea, Thumb, toast } from "@/components/ui";
import { AddressForm } from "@/components/account/address-form";
import { card, PageState, Spinner } from "@/components/order/order-parts";
import { useAddresses } from "@/hooks/use-account";
import { cartKey, useCart } from "@/hooks/use-cart";
import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import { errorMessage } from "@/lib/api/messages";
import type { CheckoutPreview, Order, PaymentMethod } from "@/lib/api/types";
import { cn, formatVnd } from "@/lib/utils";

export function CheckoutView() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: cart, isPending: cartLoading } = useCart();
  const { data: addresses, isPending: addressesLoading } = useAddresses();
  const [picked, setPicked] = useState<number | "new" | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("BANK_QR");
  const [note, setNote] = useState("");
  const [placed, setPlaced] = useState(false);
  const [oldTotal, setOldTotal] = useState<number | null>(null);

  const cartItemIds = useMemo(() => (cart?.items ?? []).filter((l) => l.purchasable).map((l) => l.id), [cart]);
  const preview = useQuery({
    queryKey: ["checkout-preview", cartItemIds],
    queryFn: () => api<CheckoutPreview>("/orders/preview", { method: "POST", body: { cartItemIds } }),
    enabled: cartItemIds.length > 0 && !placed,
  });

  const defaultId = addresses?.find((a) => a.isDefault)?.id ?? addresses?.[0]?.id ?? null;
  const pickedValid = picked === "new" || (picked !== null && !!addresses?.some((a) => a.id === picked)) ? picked : null;
  const addressId = pickedValid ?? (addresses && addresses.length === 0 ? "new" : defaultId);

  const place = useMutation({
    mutationFn: () =>
      api<Order>("/orders", {
        method: "POST",
        body: { cartItemIds, addressId, paymentMethod: method, note: note.trim() || undefined, expectedTotal: preview.data?.total },
      }),
    onSuccess: (order) => {
      setPlaced(true);
      void qc.invalidateQueries({ queryKey: cartKey });
      void qc.invalidateQueries({ queryKey: ["orders"] });
      router.replace(order.paymentMethod === "BANK_QR" ? `/orders/${order.code}/payment` : `/orders/${order.code}`);
    },
    onError: (err) => {
      if (isApiError(err) && err.message.startsWith("Prices have changed")) {
        setOldTotal(preview.data?.total ?? null);
        toast.warning("Giá vừa thay đổi", { description: "Vui lòng xem lại tổng tiền rồi bấm đặt hàng lần nữa." });
      } else {
        toast.error("Không đặt được hàng", { description: errorMessage(err) });
      }
      void qc.invalidateQueries({ queryKey: cartKey });
      void qc.invalidateQueries({ queryKey: ["checkout-preview"] });
    },
  });

  if (cartLoading || addressesLoading) return <Spinner />;
  if (!placed && cartItemIds.length === 0) {
    return (
      <PageState
        title="Không có sản phẩm nào để thanh toán"
        description="Giỏ hàng đang trống hoặc các món trong giỏ đều không mua được."
        action={
          <Link href="/cart" className="mt-2 inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
            Về giỏ hàng
          </Link>
        }
      />
    );
  }

  const lines = preview.data?.lines ?? [];
  const blocked = lines.filter((l) => !l.purchasable);
  const canPlace = typeof addressId === "number" && !!preview.data?.canPlaceOrder && blocked.length === 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <div className="flex min-w-0 flex-col gap-6">
        <section className={cn(card, "flex flex-col gap-4 p-6")}>
          <h2 className="text-h2">1. Địa chỉ giao hàng</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {addresses?.map((a) => (
              <RadioCard
                key={a.id}
                name="address"
                checked={addressId === a.id}
                onChange={() => setPicked(a.id)}
                title={`${a.recipientName} · ${a.recipientPhone}`}
                description={a.fullAddress}
                aside={a.isDefault ? <Badge>Mặc định</Badge> : undefined}
              />
            ))}
            <RadioCard
              name="address"
              checked={addressId === "new"}
              onChange={() => setPicked("new")}
              title={addresses && addresses.length > 0 ? "Giao đến địa chỉ khác" : "Thêm địa chỉ giao hàng"}
              description="Địa chỉ mới sẽ được lưu vào sổ địa chỉ"
            />
          </div>
          {addressId === "new" && (
            <AddressForm
              className="rounded-md border border-line bg-canvas p-5"
              submitLabel="Lưu và giao đến đây"
              onSaved={(a) => {
                setPicked(a.id);
                toast.success("Đã lưu địa chỉ");
              }}
              onCancel={addresses && addresses.length > 0 ? () => setPicked(null) : undefined}
            />
          )}
        </section>

        <section className={cn(card, "flex flex-col gap-4 p-6")}>
          <h2 className="text-h2">2. Phương thức thanh toán</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <RadioCard
              name="method"
              checked={method === "BANK_QR"}
              onChange={() => setMethod("BANK_QR")}
              title="Chuyển khoản QR"
              description="Quét mã bằng app ngân hàng, xác nhận tự động trong vài giây."
            />
            <RadioCard
              name="method"
              checked={method === "COD"}
              onChange={() => setMethod("COD")}
              title="Thanh toán khi nhận hàng"
              description="Trả tiền mặt cho shipper khi nhận hàng."
            />
          </div>
        </section>

        <section className={cn(card, "flex flex-col gap-4 p-6")}>
          <h2 className="text-h2">3. Ghi chú</h2>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: giao giờ hành chính"
            rows={3}
            maxLength={500}
            hint="Không bắt buộc"
          />
        </section>
      </div>

      <aside className={cn(card, "flex flex-col gap-5 self-start p-6 lg:sticky lg:top-24")}>
        <p className="text-label uppercase">Đơn hàng ({lines.reduce((s, l) => s + l.quantity, 0)} sản phẩm)</p>
        {preview.isPending ? (
          <Spinner />
        ) : preview.isError ? (
          <div className="flex flex-col items-start gap-2 text-body-sm">
            <p className="text-danger">{errorMessage(preview.error)}</p>
            <Button size="sm" variant="secondary" onClick={() => preview.refetch()}>
              Thử lại
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-4">
              {lines.map((l) => (
                <li key={l.cartItemId ?? l.modelId} className="flex gap-3">
                  <Thumb src={l.imageUrl} alt={l.itemName} className={cn("w-14", !l.purchasable && "opacity-50")} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body-sm font-semibold">{l.itemName}</span>
                    <span className="text-body-sm text-ink-muted">
                      {l.color} · {l.size} · SL {l.quantity}
                    </span>
                    {!l.purchasable && <span className="text-body-sm text-danger">{l.problem === "Out of stock" ? "Hết hàng" : l.problem?.startsWith("Only") ? `Chỉ còn ${l.availableQuantity}` : "Không còn bán"}</span>}
                  </div>
                  <Price value={l.lineTotal ?? 0} size="sm" />
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-3 border-t border-line pt-4 text-body-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Tạm tính</dt>
                <dd className="tabular-nums">{formatVnd(preview.data.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Phí giao hàng</dt>
                <dd className="tabular-nums">{formatVnd(preview.data.shippingFee)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <dt className="text-body font-semibold">Tổng cộng</dt>
                <dd>
                  <Price value={preview.data.total} size="lg" />
                </dd>
              </div>
            </dl>
            {oldTotal !== null && oldTotal !== preview.data.total && (
              <p className="text-body-sm text-warning">
                Tổng tiền vừa đổi từ {formatVnd(oldTotal)} thành {formatVnd(preview.data.total)} do shop cập nhật giá. Vui lòng kiểm tra lại trước khi đặt.
              </p>
            )}
            {blocked.length > 0 && (
              <p className="text-body-sm text-ink-muted">
                Có món vừa hết hàng.{" "}
                <Link href="/cart" className="font-semibold underline underline-offset-4">
                  Cập nhật giỏ hàng
                </Link>
              </p>
            )}
          </>
        )}
        <Button block loading={place.isPending || placed} disabled={!canPlace} onClick={() => place.mutate()}>
          Đặt hàng
        </Button>
        {typeof addressId !== "number" && <p className="text-center text-body-sm text-ink-muted">Lưu địa chỉ giao hàng để đặt hàng.</p>}
      </aside>
    </div>
  );
}
