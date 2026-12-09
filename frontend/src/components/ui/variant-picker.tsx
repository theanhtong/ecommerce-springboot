"use client";

import { Ruler } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VariantColor {
  name: string;
  hex: string;
  available?: boolean;
}

export interface VariantSize {
  label: string;
  stock?: number;
}

export interface VariantValue {
  color?: string;
  size?: string;
}

export interface VariantPickerProps {
  colors: VariantColor[];
  sizes: VariantSize[];
  value: VariantValue;
  onChange?: (value: VariantValue) => void;
  sizeGuideHref?: string;
  lowStockThreshold?: number;
}

export function VariantPicker({
  colors,
  sizes,
  value,
  onChange,
  sizeGuideHref,
  lowStockThreshold = 3,
}: VariantPickerProps) {
  const current = sizes.find((s) => s.label === value.size);
  const pick = (patch: VariantValue) => onChange?.({ ...value, ...patch });
  const lowStock =
    current?.stock !== undefined && current.stock > 0 && current.stock <= lowStockThreshold ? current.stock : null;

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div role="radiogroup" aria-label="Màu sắc" className="flex flex-col gap-3">
        <div className="flex h-5 items-baseline gap-3 whitespace-nowrap">
          <span className="text-label uppercase">Màu sắc</span>
          <span className="truncate text-body-sm text-ink-muted">{value.color}</span>
        </div>
        <div className="flex gap-3 p-1">
          {colors.map((c) => {
            const selected = c.name === value.color;
            const soldOut = c.available === false;
            return (
              <button
                key={c.name}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={soldOut ? `${c.name}, hết hàng` : c.name}
                title={c.name}
                disabled={soldOut}
                onClick={() => pick({ color: c.name })}
                className={cn(
                  "relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-full ring-offset-2 ring-offset-surface",
                  "shadow-[inset_0_0_0_1px_rgba(128,128,128,0.45)] focus-visible:outline-none",
                  selected ? "ring-2 ring-primary" : "focus-visible:ring-2 focus-visible:ring-line-strong",
                  soldOut && "cursor-not-allowed opacity-30 grayscale",
                )}
                style={{ background: c.hex }}
              />
            );
          })}
        </div>
      </div>

      <div role="radiogroup" aria-label="Kích thước" className="flex flex-col gap-3">
        <div className="flex h-5 items-center justify-between whitespace-nowrap">
          <span className="text-label uppercase">Kích thước</span>
          {sizeGuideHref && (
            <a href={sizeGuideHref} className="inline-flex items-center gap-1.5 text-body-sm underline underline-offset-4">
              <Ruler aria-hidden className="size-4" />
              Bảng size
            </a>
          )}
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,52px)] gap-2">
          {sizes.map((s) => {
            const selected = s.label === value.size;
            const soldOut = s.stock === 0;
            return (
              <button
                key={s.label}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={soldOut ? `${s.label}, hết hàng` : s.label}
                disabled={soldOut}
                onClick={() => pick({ size: s.label })}
                className={cn(
                  "h-10 w-[52px] cursor-pointer whitespace-nowrap rounded-sm border text-body-sm font-semibold",
                  selected
                    ? "border-primary bg-primary text-on-primary"
                    : "border-line-strong bg-surface text-ink hover:enabled:border-ink",
                  soldOut && "cursor-not-allowed opacity-30",
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <p className="h-5 text-body-sm text-warning">{lowStock !== null && `Chỉ còn ${lowStock} sản phẩm`}</p>
      </div>
    </div>
  );
}
