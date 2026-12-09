"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, PaymentQrCard } from "@/components/ui";

export function PaymentDemo({ orderCode, amount }: { orderCode: string; amount: number }) {
  const router = useRouter();
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setExpiresAt(new Date(Date.now() + 30 * 60 * 1000).toISOString()), 0);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PaymentQrCard
        orderCode={orderCode}
        amount={amount}
        bankName="MBBank"
        accountNumber="0123456789"
        accountName="NGUYEN VAN A"
        transferContent={orderCode}
        expiresAt={expiresAt}
        status={paid ? "PAID" : "UNPAID"}
        onDone={() => router.push(`/orders/${orderCode}`)}
      />
      {!paid && (
        <Button variant="ghost" className="self-start" onClick={() => setPaid(true)}>
          Giả lập đã nhận tiền
        </Button>
      )}
    </div>
  );
}
