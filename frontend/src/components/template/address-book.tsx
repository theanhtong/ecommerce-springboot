"use client";

import { useState } from "react";
import { Badge, Button, Input, toast } from "@/components/ui";
import { MOCK_ADDRESSES } from "@/lib/mock";

export function AddressBook() {
  const [addresses, setAddresses] = useState(MOCK_ADDRESSES);
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-6 rounded-md border border-line bg-surface shadow-card p-6 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-h2">Sổ địa chỉ</h2>
        {!adding && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            Thêm địa chỉ
          </Button>
        )}
      </div>

      {adding && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setAdding(false);
            toast.info("Bản mẫu: chưa nối API");
          }}
          className="grid gap-x-4 gap-y-1 rounded-md border border-line bg-canvas p-5 md:grid-cols-2"
        >
          <Input label="Người nhận" placeholder="Nguyễn Văn A" />
          <Input label="Số điện thoại" type="tel" placeholder="0912345678" />
          <Input label="Tỉnh / Thành phố" placeholder="TP. Hồ Chí Minh" />
          <Input label="Phường / Xã" placeholder="Phường Bến Nghé" />
          <Input label="Số nhà, tên đường" placeholder="12 Nguyễn Huệ" className="md:col-span-2" />
          <div className="flex gap-3 md:col-span-2">
            <Button type="submit">Lưu địa chỉ</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Huỷ
            </Button>
          </div>
        </form>
      )}

      <ul className="-mb-5 flex flex-col divide-y divide-line">
        {addresses.map((a) => (
          <li key={a.id} className="flex flex-col gap-3 py-5 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{a.recipientName}</span>
                <span className="text-ink-muted">· {a.recipientPhone}</span>
                {a.isDefault && <Badge>Mặc định</Badge>}
              </div>
              <span className="text-body-sm text-ink-muted">{a.fullAddress}</span>
            </div>
            <div className="flex shrink-0 gap-4 text-body-sm">
              {!a.isDefault && (
                <button
                  type="button"
                  className="cursor-pointer underline underline-offset-4"
                  onClick={() => setAddresses((list) => list.map((x) => ({ ...x, isDefault: x.id === a.id })))}
                >
                  Đặt mặc định
                </button>
              )}
              <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => toast.info("Bản mẫu: chưa nối API")}>
                Sửa
              </button>
              <button
                type="button"
                className="cursor-pointer text-danger underline underline-offset-4"
                onClick={() => setAddresses((list) => list.filter((x) => x.id !== a.id))}
              >
                Xoá
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
