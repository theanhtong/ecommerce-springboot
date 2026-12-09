"use client";

import { Input, Select, Textarea } from "@/components/ui";
import { useCategories } from "@/hooks/use-admin";
import type { Gender } from "@/lib/api/types";

export interface GeneralValue {
  name: string;
  slug: string;
  categoryId: string;
  gender: Gender;
  description: string;
}

export const GENDERS = [
  { value: "UNISEX", label: "Unisex" },
  { value: "MEN", label: "Nam" },
  { value: "WOMEN", label: "Nữ" },
];

export function validateGeneral(v: GeneralValue) {
  const e: Record<string, string> = {};
  if (!v.name.trim()) e.name = "Vui lòng nhập tên sản phẩm.";
  if (!v.categoryId) e.categoryId = "Vui lòng chọn danh mục.";
  return e;
}

export function ItemGeneral({
  value,
  onChange,
  errors,
  showSlug,
}: {
  value: GeneralValue;
  onChange: (v: GeneralValue) => void;
  errors: Record<string, string>;
  showSlug: boolean;
}) {
  const categories = useCategories();
  const set = (patch: Partial<GeneralValue>) => onChange({ ...value, ...patch });
  return (
    <div className="grid gap-x-4 gap-y-1 md:grid-cols-2">
      <Input label="Tên sản phẩm" value={value.name} onChange={(e) => set({ name: e.target.value })} placeholder="Áo Thun Basic" maxLength={200} error={errors.name} className="md:col-span-2" />
      {showSlug && (
        <Input label="Slug" value={value.slug} onChange={(e) => set({ slug: e.target.value })} maxLength={220} error={errors.slug} hint="Dùng trong đường dẫn /products/..." className="md:col-span-2" />
      )}
      <Select
        label="Danh mục"
        value={value.categoryId}
        onChange={(e) => set({ categoryId: e.target.value })}
        error={errors.categoryId}
        options={[{ value: "", label: "Chọn danh mục" }, ...(categories.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))]}
      />
      <Select label="Giới tính" value={value.gender} onChange={(e) => set({ gender: e.target.value as Gender })} options={GENDERS} />
      <Textarea label="Mô tả" value={value.description} onChange={(e) => set({ description: e.target.value })} rows={5} className="md:col-span-2" />
    </div>
  );
}
