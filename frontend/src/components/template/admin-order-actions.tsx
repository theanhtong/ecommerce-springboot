"use client";

import { Button, Select, Textarea, toast } from "@/components/ui";
import type { MockOrder } from "@/lib/mock";

const NEXT: Record<string, Array<{ value: string; label: string }>> = {
  PENDING: [
    { value: "CONFIRMED", label: "Xác nhận đơn" },
    { value: "CANCELLED", label: "Huỷ đơn" },
  ],
  CONFIRMED: [
    { value: "SHIPPING", label: "Bắt đầu giao" },
    { value: "CANCELLED", label: "Huỷ đơn" },
  ],
  SHIPPING: [
    { value: "DELIVERED", label: "Đã giao thành công" },
    { value: "RETURNED", label: "Khách trả hàng" },
  ],
};

export function AdminOrderActions({ order }: { order: MockOrder }) {
  const next = NEXT[order.status] ?? [];
  const demo = () => toast.info("Bản mẫu: chưa nối API");
  return (
    <div className="flex flex-col gap-1">
      {next.length > 0 ? (
        <>
          <Select label="Chuyển trạng thái" options={next} />
          <Textarea label="Ghi chú" rows={2} placeholder="Không bắt buộc" />
          <Button onClick={demo} className="self-start">
            Cập nhật
          </Button>
        </>
      ) : (
        <p className="text-body-sm text-ink-muted">Đơn đã ở trạng thái cuối, không thể chuyển tiếp.</p>
      )}
      {order.paymentMethod === "COD" && order.paymentStatus === "UNPAID" && (
        <Button variant="secondary" onClick={demo} className="mt-4 self-start">
          Đánh dấu đã thu tiền
        </Button>
      )}
    </div>
  );
}
