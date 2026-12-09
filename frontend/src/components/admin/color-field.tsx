"use client";

import { useId, useState } from "react";
import { suggestHex } from "@/lib/colors";
import { cn } from "@/lib/utils";

export interface ColorValue {
  name: string;
  hex: string | null;
}

export function ColorField({
  value,
  onChange,
  error,
  className,
}: {
  value: ColorValue;
  onChange: (value: ColorValue) => void;
  error?: string;
  className?: string;
}) {
  const id = useId();
  const [picked, setPicked] = useState(false);

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-label uppercase">
        Màu
      </label>
      <div
        className={cn(
          "flex h-11 items-center gap-2 rounded-sm border bg-surface pl-1.5 pr-3 focus-within:border-ink",
          error ? "border-danger" : "border-line-strong",
        )}
      >
        <label
          title="Chọn mã màu"
          className={cn(
            "relative size-8 shrink-0 cursor-pointer rounded-[3px] border",
            value.hex ? "border-line-strong" : "border-dashed border-line-strong",
          )}
          style={{ background: value.hex ?? "transparent" }}
        >
          <span className="sr-only">Chọn mã màu</span>
          <input
            type="color"
            value={value.hex ?? "#cccccc"}
            onChange={(e) => {
              setPicked(true);
              onChange({ ...value, hex: e.target.value });
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <input
          id={id}
          value={value.name}
          autoComplete="off"
          maxLength={50}
          placeholder="Tên màu, ví dụ Đen"
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const name = e.target.value;
            onChange({ name, hex: picked ? value.hex : (suggestHex(name) ?? value.hex) });
          }}
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-muted/70"
        />
        <span className="shrink-0 text-[12px] uppercase text-ink-muted tabular-nums">{value.hex ?? ""}</span>
      </div>
      {error && <span className="text-body-sm text-danger">{error}</span>}
    </div>
  );
}
