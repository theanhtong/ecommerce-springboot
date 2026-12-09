"use client";

import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { Badge, Button, confirm, toast } from "@/components/ui";
import { PageState, Spinner } from "@/components/order/order-parts";
import { useAddresses, useDeleteAddress, useSetDefaultAddress } from "@/hooks/use-account";
import { errorMessage } from "@/lib/api/messages";
import { AddressForm } from "./address-form";

export function AddressBook() {
  const { data: addresses, isPending, error } = useAddresses();
  const setDefault = useSetDefaultAddress();
  const remove = useDeleteAddress();
  const [editing, setEditing] = useState<number | "new" | null>(null);

  if (isPending) return <Spinner />;
  if (!addresses) return <PageState title="Không tải được sổ địa chỉ" description={errorMessage(error)} />;

  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-surface p-6 shadow-card md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h2">Sổ địa chỉ</h2>
        {editing !== "new" && (
          <Button size="sm" variant="secondary" onClick={() => setEditing("new")}>
            <Plus aria-hidden className="size-4" />
            Thêm địa chỉ
          </Button>
        )}
      </div>

      {editing === "new" && (
        <AddressForm
          className="rounded-md border border-line bg-canvas p-5"
          onSaved={() => {
            setEditing(null);
            toast.success("Đã thêm địa chỉ");
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {addresses.length === 0 && editing !== "new" && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <MapPin aria-hidden className="size-6" />
          </span>
          <p className="text-ink-muted">Chưa có địa chỉ nào. Thêm địa chỉ để đặt hàng nhanh hơn.</p>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {addresses.map((a) =>
          editing === a.id ? (
            <li key={a.id}>
              <AddressForm
                address={a}
                className="rounded-md border border-primary bg-canvas p-5"
                onSaved={() => {
                  setEditing(null);
                  toast.success("Đã cập nhật địa chỉ");
                }}
                onCancel={() => setEditing(null)}
              />
            </li>
          ) : (
            <li key={a.id} className="flex flex-col gap-3 rounded-md border border-line p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{a.recipientName}</span>
                  <span className="text-ink-muted">· {a.recipientPhone}</span>
                  {a.isDefault && <Badge tone="accent">· Mặc định</Badge>}
                </div>
                <span className="text-body-sm text-ink-muted">{a.fullAddress}</span>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {!a.isDefault && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={setDefault.isPending}
                    onClick={() => setDefault.mutate(a.id, { onError: (err) => toast.error(errorMessage(err)) })}
                  >
                    Đặt mặc định
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => setEditing(a.id)}>
                  Sửa
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={remove.isPending}
                  onClick={async () => {
                    if (!(await confirm({ title: "Xoá địa chỉ này?", description: `${a.recipientName} · ${a.fullAddress}`, confirmText: "Xoá", danger: true }))) return;
                    remove.mutate(a.id, {
                      onSuccess: () => toast.success("Đã xoá địa chỉ"),
                      onError: (err) => toast.error(errorMessage(err)),
                    });
                  }}
                >
                  Xoá
                </Button>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
