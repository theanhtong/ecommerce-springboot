"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button, confirm, PaymentQrCard, toast } from "@/components/ui";
import { useCancelOrder, useOrder, usePaymentInfo } from "@/hooks/use-account";
import { errorMessage } from "@/lib/api/messages";
import { translateNote } from "@/lib/order-notes";
import { ChevronDown } from "lucide-react";
import { cn, formatVnd } from "@/lib/utils";
import { card, OrderItems, OrderTotals, PageState, Spinner } from "./order-parts";

export function OrderPayment({ code }: { code: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const order = useOrder(code, 4000);
  const cancel = useCancelOrder(code);
  const open = order.data?.status === "PENDING" && order.data.paymentStatus === "UNPAID";
  const payment = usePaymentInfo(code, !!open);
  const paid = payment.data?.paymentStatus === "PAID";

  useEffect(() => {
    if (paid) void qc.invalidateQueries({ queryKey: ["order", code] });
  }, [paid, qc, code]);

  if (order.isPending || payment.isPending) return <Spinner />;
  if (!order.data) return <PageState title="Không tải được đơn hàng" description={errorMessage(order.error)} />;

  const o = order.data;
  if (o.paymentMethod !== "BANK_QR") {
    return (
      <PageState
        title="Đơn này thanh toán khi nhận hàng"
        action={<Link href={`/orders/${code}`} className="mt-2 font-semibold text-primary underline underline-offset-4">Xem đơn hàng</Link>}
      />
    );
  }
  if (o.status === "CANCELLED") {
    return (
      <PageState
        title="Đơn hàng đã huỷ"
        description={`${o.cancelReason ? `Lý do: ${translateNote(o.cancelReason)}. ` : ""}Đơn đã huỷ nên không thể thanh toán nữa, vui lòng không chuyển khoản.`}
        action={<Link href="/" className="mt-2 font-semibold text-primary underline underline-offset-4">Tiếp tục mua sắm</Link>}
      />
    );
  }

  const onCancel = async () => {
    const ok = await confirm({
      title: `Huỷ đơn ${o.code}?`,
      description: "Sau khi huỷ, vui lòng không chuyển khoản cho đơn này nữa.",
      confirmText: "Huỷ đơn",
      cancelText: "Giữ đơn",
      danger: true,
    });
    if (!ok) return;
    cancel.mutate("", {
      onSuccess: () => toast.success("Đã huỷ đơn hàng"),
      onError: (err) => toast.error(errorMessage(err)),
    });
  };
  const qty = o.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <header className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-h1">Thanh toán đơn hàng</h1>
        <p className="text-ink-muted">
          Đơn <span className="font-semibold text-ink tabular-nums">{o.code}</span> · {qty} sản phẩm · {formatVnd(o.total)}
        </p>
      </header>

      {payment.data ? (
        <PaymentQrCard
          orderCode={o.code}
          amount={payment.data.remainingAmount > 0 ? payment.data.remainingAmount : payment.data.amount}
          paidAmount={payment.data.paidAmount}
          bankName={payment.data.bankName}
          accountNumber={payment.data.accountNumber}
          accountName={payment.data.accountName}
          transferContent={payment.data.transferContent}
          qrUrl={payment.data.qrImageUrl}
          expiresAt={payment.data.expiresAt}
          status={paid || o.paymentStatus === "PAID" ? "PAID" : "UNPAID"}
          onDone={() => router.push(`/orders/${o.code}`)}
        />
      ) : (
        <PageState title="Không tải được thông tin chuyển khoản" description={errorMessage(payment.error)} />
      )}

      <details className={cn(card, "group")}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold">
          <span>Xem sản phẩm ({qty})</span>
          <ChevronDown aria-hidden className="size-4 text-ink-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-5 border-t border-line p-5">
          <OrderItems order={o} />
          <div className="border-t border-line pt-4">
            <OrderTotals order={o} />
          </div>
        </div>
      </details>

      {open && (
        <div className="flex items-center justify-between gap-4">
          <Link href={`/orders/${o.code}`} className="text-body-sm font-semibold text-ink-muted hover:text-ink">
            Xem chi tiết đơn
          </Link>
          {o.cancellable ? (
            <Button size="sm" variant="secondary" loading={cancel.isPending} onClick={onCancel}>
              Huỷ đơn
            </Button>
          ) : (
            <span className="text-body-sm text-ink-muted">Đã nhận một phần tiền, liên hệ shop nếu muốn huỷ</span>
          )}
        </div>
      )}
    </div>
  );
}
