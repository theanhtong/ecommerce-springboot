"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PaymentQrCard } from "@/components/ui";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { PaymentInfo } from "@/lib/api/types";
import { formatVnd } from "@/lib/utils";
import { PageState, Spinner } from "./order-parts";

export function LinkPayment({ token }: { token: string }) {
  const payment = useQuery({
    queryKey: ["payment-link", token],
    queryFn: () => api<PaymentInfo>(`/pay/${encodeURIComponent(token)}`),
    refetchInterval: (q) => (q.state.data && q.state.data.paymentStatus !== "PAID" && q.state.data.qrImageUrl ? 4000 : false),
    retry: false,
  });

  if (payment.isPending) return <Spinner />;
  if (!payment.data) {
    return <PageState title="Liên kết thanh toán không hợp lệ" description={errorMessage(payment.error)} />;
  }

  const p = payment.data;
  const paid = p.paymentStatus === "PAID";
  if (!paid && !p.qrImageUrl) {
    return (
      <PageState
        title="Liên kết đã hết hạn"
        description={`Đơn ${p.orderCode} không còn nhận thanh toán. Nếu bạn đã chuyển tiền, shop sẽ liên hệ để hoàn lại.`}
        action={<Link href="/" className="mt-2 font-semibold text-primary underline underline-offset-4">Về trang chủ</Link>}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <header className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-h1">Thanh toán phần còn thiếu</h1>
        <p className="text-ink-muted">
          Đơn <span className="font-semibold text-ink tabular-nums">{p.orderCode}</span> · tổng {formatVnd(p.amount)}
        </p>
      </header>
      <PaymentQrCard
        orderCode={p.orderCode}
        amount={paid ? p.paidAmount : p.remainingAmount}
        paidAmount={p.paidAmount}
        bankName={p.bankName}
        accountNumber={p.accountNumber}
        accountName={p.accountName}
        transferContent={p.transferContent}
        qrUrl={p.qrImageUrl}
        expiresAt={p.expiresAt}
        status={paid ? "PAID" : "UNPAID"}
      />
      {!paid && (
        <p className="text-center text-body-sm text-ink-muted">
          Nếu chuyển tay, ghi đúng nội dung <span className="font-semibold text-ink">{p.transferContent}</span> để shop nhận được tiền.
        </p>
      )}
    </div>
  );
}
