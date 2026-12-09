"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Input, Price, RadioCard, Textarea } from "@/components/ui";
import { MOCK_ADDRESSES, MOCK_CART } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";
import { LineThumb } from "./line-thumb";

export function CheckoutView() {
  const router = useRouter();
  const [addressId, setAddressId] = useState<number | "new">(MOCK_ADDRESSES[0].id);
  const [method, setMethod] = useState<"COD" | "BANK_QR">("BANK_QR");
  const [placing, setPlacing] = useState(false);
  const lines = MOCK_CART.filter((l) => l.status === "AVAILABLE");
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shipping = 30000;

  const place = () => {
    setPlacing(true);
    setTimeout(() => router.push(method === "BANK_QR" ? "/orders/DH261209QRPAY1/payment" : "/orders/DH261209QRPAY1"), 800);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 md:px-8 md:pt-14">
      <h1 className="mb-8 text-h1 md:text-display">Thanh toán</h1>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-10">
          <section className="flex flex-col gap-4 rounded-md border border-line bg-surface shadow-card p-6">
            <h2 className="text-h2">1. Địa chỉ giao hàng</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {MOCK_ADDRESSES.map((a) => (
                <RadioCard
                  key={a.id}
                  name="address"
                  checked={addressId === a.id}
                  onChange={() => setAddressId(a.id)}
                  title={`${a.recipientName} · ${a.recipientPhone}`}
                  description={a.fullAddress}
                  aside={a.isDefault ? <Badge>Mặc định</Badge> : undefined}
                />
              ))}
              <RadioCard
                name="address"
                checked={addressId === "new"}
                onChange={() => setAddressId("new")}
                title="Giao đến địa chỉ khác"
                description="Thêm địa chỉ mới vào sổ địa chỉ"
              />
            </div>
            {addressId === "new" && (
              <div className="grid gap-x-4 gap-y-1 rounded-md border border-line bg-canvas p-5 md:grid-cols-2">
                <Input label="Người nhận" placeholder="Nguyễn Văn A" />
                <Input label="Số điện thoại" type="tel" placeholder="0912345678" />
                <Input label="Tỉnh / Thành phố" placeholder="TP. Hồ Chí Minh" />
                <Input label="Phường / Xã" placeholder="Phường Bến Nghé" />
                <Input label="Số nhà, tên đường" placeholder="12 Nguyễn Huệ" className="md:col-span-2" />
              </div>
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-md border border-line bg-surface shadow-card p-6">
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

          <section className="flex flex-col gap-4 rounded-md border border-line bg-surface shadow-card p-6">
            <h2 className="text-h2">3. Ghi chú</h2>
            <Textarea placeholder="Ví dụ: giao giờ hành chính" rows={3} hint="Không bắt buộc" />
          </section>
        </div>

        <aside className="flex flex-col gap-5 self-start rounded-md border border-line bg-surface p-6 shadow-card lg:sticky lg:top-24">
          <p className="text-label uppercase">Đơn hàng ({lines.length} sản phẩm)</p>
          <ul className="flex flex-col gap-4">
            {lines.map((l) => (
              <li key={l.id} className="flex gap-3">
                <LineThumb color={l.color} className="w-14" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body-sm font-semibold">{l.itemName}</span>
                  <span className="text-body-sm text-ink-muted">
                    {l.color} · {l.size} · SL {l.quantity}
                  </span>
                </div>
                <Price value={l.unitPrice * l.quantity} size="sm" />
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-3 border-t border-line pt-4 text-body-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Tạm tính</dt>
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
          <Button block loading={placing} onClick={place}>
            Đặt hàng
          </Button>
          <p className="text-center text-body-sm text-ink-muted">
            Bấm Đặt hàng là bạn đồng ý với điều khoản mua hàng của Shop.
          </p>
        </aside>
      </div>
    </div>
  );
}
