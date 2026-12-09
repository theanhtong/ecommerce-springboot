"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import { PHONE_RE } from "@/lib/api/auth";
import type { AddressInput } from "@/lib/api/types";

export function AddressFields({
  pending,
  defaults,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  defaults?: { recipientName: string; recipientPhone: string };
  onSubmit: (address: AddressInput, note: string) => void;
  onCancel: () => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const address = {
      recipientName: String(f.get("recipientName") ?? "").trim(),
      recipientPhone: String(f.get("recipientPhone") ?? "").replace(/\s/g, ""),
      province: String(f.get("province") ?? "").trim(),
      ward: String(f.get("ward") ?? "").trim(),
      streetAddress: String(f.get("streetAddress") ?? "").trim(),
    };
    const local: Record<string, string> = {};
    if (!address.recipientName) local.recipientName = "Bắt buộc";
    if (!PHONE_RE.test(address.recipientPhone)) local.recipientPhone = "Số điện thoại không hợp lệ";
    if (!address.province) local.province = "Bắt buộc";
    if (!address.ward) local.ward = "Bắt buộc";
    if (!address.streetAddress) local.streetAddress = "Bắt buộc";
    setErrors(local);
    if (!Object.keys(local).length) onSubmit(address, String(f.get("note") ?? "").trim());
  };
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-1">
      <Input name="recipientName" label="Người nhận" defaultValue={defaults?.recipientName} error={errors.recipientName} maxLength={100} />
      <Input name="recipientPhone" label="Số điện thoại" type="tel" defaultValue={defaults?.recipientPhone} error={errors.recipientPhone} />
      <Input name="province" label="Tỉnh / Thành phố" error={errors.province} maxLength={100} />
      <Input name="ward" label="Phường / Xã" error={errors.ward} maxLength={100} />
      <Input name="streetAddress" label="Số nhà, tên đường" error={errors.streetAddress} maxLength={255} />
      <Textarea name="note" label="Ghi chú" rows={2} placeholder="Không bắt buộc" maxLength={255} />
      <div className="flex gap-3">
        <Button type="submit" loading={pending}>
          Lưu địa chỉ
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Huỷ
        </Button>
      </div>
    </form>
  );
}
