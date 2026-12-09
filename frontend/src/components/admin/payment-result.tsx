import { Badge, type Tone } from "@/components/ui";
import type { PaymentResult } from "@/lib/api/types";

export const PAYMENT_RESULT: Record<PaymentResult, [Tone, string]> = {
  APPLIED: ["success", "Đã khớp"],
  EXCESS: ["info", "Chuyển dư"],
  LATE: ["warning", "Đến muộn"],
  UNMATCHED: ["danger", "Chưa khớp"],
};

export function PaymentResultBadge({ result }: { result: PaymentResult }) {
  const [tone, label] = PAYMENT_RESULT[result];
  return <Badge tone={tone}>{label}</Badge>;
}
