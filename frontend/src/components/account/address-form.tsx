"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, toast } from "@/components/ui";
import { useSaveAddress } from "@/hooks/use-account";
import { PHONE_RE } from "@/lib/api/auth";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import type { Address } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function AddressForm({
  address,
  onSaved,
  onCancel,
  submitLabel = "Lưu địa chỉ",
  className,
}: {
  address?: Address;
  onSaved: (address: Address) => void;
  onCancel?: () => void;
  submitLabel?: string;
  className?: string;
}) {
  const save = useSaveAddress();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const f = new FormData(e.currentTarget);
    const input = {
      recipientName: String(f.get("recipientName") ?? "").trim(),
      recipientPhone: String(f.get("recipientPhone") ?? "").replace(/\s/g, ""),
      province: String(f.get("province") ?? "").trim(),
      ward: String(f.get("ward") ?? "").trim(),
      streetAddress: String(f.get("streetAddress") ?? "").trim(),
      isDefault: f.get("isDefault") === "on" || undefined,
    };
    const local: Record<string, string> = {};
    if (!input.recipientName) local.recipientName = "Vui lòng nhập tên người nhận.";
    if (!PHONE_RE.test(input.recipientPhone)) local.recipientPhone = "Số điện thoại không hợp lệ.";
    if (!input.province) local.province = "Vui lòng nhập tỉnh / thành phố.";
    if (!input.ward) local.ward = "Vui lòng nhập phường / xã.";
    if (!input.streetAddress) local.streetAddress = "Vui lòng nhập số nhà, tên đường.";
    setErrors(local);
    if (Object.keys(local).length) return;

    save.mutate(
      { id: address?.id, input },
      {
        onSuccess: (saved) => onSaved(saved),
        onError: (err) => {
          const fields = fieldErrors(err);
          setErrors(fields);
          if (!Object.keys(fields).length) toast.error(errorMessage(err));
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={onSubmit} className={cn("grid gap-x-4 gap-y-1 md:grid-cols-2", className)}>
      <Input name="recipientName" label="Người nhận" placeholder="Nguyễn Văn A" defaultValue={address?.recipientName} maxLength={100} error={errors.recipientName} />
      <Input name="recipientPhone" label="Số điện thoại" type="tel" placeholder="0912345678" defaultValue={address?.recipientPhone} error={errors.recipientPhone} />
      <Input name="province" label="Tỉnh / Thành phố" placeholder="TP. Hồ Chí Minh" defaultValue={address?.province} maxLength={100} error={errors.province} />
      <Input name="ward" label="Phường / Xã" placeholder="Phường Bến Nghé" defaultValue={address?.ward} maxLength={100} error={errors.ward} />
      <Input
        name="streetAddress"
        label="Số nhà, tên đường"
        placeholder="12 Nguyễn Huệ"
        defaultValue={address?.streetAddress}
        maxLength={255}
        error={errors.streetAddress}
        className="md:col-span-2"
      />
      {!address?.isDefault && (
        <label className="mb-5 flex items-center gap-2 text-body-sm md:col-span-2">
          <input type="checkbox" name="isDefault" className="size-4 accent-[var(--primary)]" />
          Đặt làm địa chỉ mặc định
        </label>
      )}
      <div className="flex gap-3 md:col-span-2">
        <Button type="submit" loading={save.isPending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Huỷ
          </Button>
        )}
      </div>
    </form>
  );
}
