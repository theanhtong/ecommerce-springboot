"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, toast } from "@/components/ui";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { AdminItem } from "@/lib/api/types";
import { ColorField } from "./color-field";
import { Panel } from "./admin-ui";
import { ImagePicker } from "./image-picker";
import { ItemGeneral, validateGeneral, type GeneralValue } from "./item-general";

interface SizeRow {
  key: number;
  size: string;
  price: string;
  quantity: string;
}
interface ColorGroup {
  key: number;
  color: string;
  colorHex: string | null;
  images: string[];
  sizes: SizeRow[];
}

let seq = 0;
const newSize = (price = "", size = ""): SizeRow => ({ key: ++seq, size, price, quantity: "0" });
const newGroup = (): ColorGroup => ({ key: ++seq, color: "", colorHex: null, images: [], sizes: [newSize()] });

export function ItemCreate() {
  const router = useRouter();
  const qc = useQueryClient();
  const [general, setGeneral] = useState<GeneralValue>({ name: "", slug: "", categoryId: "", gender: "UNISEX", description: "" });
  const [groups, setGroups] = useState<ColorGroup[]>([newGroup()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const patchGroup = (key: number, patch: Partial<ColorGroup>) => setGroups((gs) => gs.map((g) => (g.key === key ? { ...g, ...patch } : g)));
  const patchSize = (gk: number, sk: number, patch: Partial<SizeRow>) =>
    setGroups((gs) => gs.map((g) => (g.key === gk ? { ...g, sizes: g.sizes.map((s) => (s.key === sk ? { ...s, ...patch } : s)) } : g)));

  const validate = () => {
    const e = validateGeneral(general);
    const seen = new Set<string>();
    groups.forEach((g, gi) => {
      if (!g.color.trim()) e[`g${g.key}.color`] = "Nhập tên màu";
      if (g.images.length === 0) e[`g${g.key}.images`] = "Mỗi màu cần ít nhất một ảnh.";
      g.sizes.forEach((s) => {
        if (!s.size.trim()) e[`s${s.key}.size`] = "Nhập size";
        const price = Number(s.price);
        if (s.price === "" || !Number.isInteger(price) || price < 0) e[`s${s.key}.price`] = "Giá không hợp lệ";
        const qty = Number(s.quantity);
        if (!Number.isInteger(qty) || qty < 0) e[`s${s.key}.quantity`] = "SL không hợp lệ";
        const id = `${g.color.trim().toLowerCase()}|${s.size.trim().toLowerCase()}`;
        if (g.color.trim() && s.size.trim() && seen.has(id)) e[`s${s.key}.size`] = "Trùng phân loại";
        seen.add(id);
      });
      if (gi === 0 && g.sizes.length === 0) e.models = "Cần ít nhất một phân loại.";
    });
    return e;
  };

  const submit = async (status: "ACTIVE" | "INACTIVE") => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Vui lòng kiểm tra lại các ô báo lỗi");
      return;
    }
    let order = 0;
    const models = groups.flatMap((g) =>
      g.sizes.map((s) => ({
        color: g.color.trim(),
        colorHex: g.colorHex ?? undefined,
        size: s.size.trim().toUpperCase(),
        price: Number(s.price),
        quantity: Number(s.quantity),
        sortOrder: order++,
        images: g.images,
      })),
    );
    setSaving(true);
    try {
      const item = await api<AdminItem>("/admin/items", {
        method: "POST",
        body: {
          name: general.name.trim(),
          description: general.description.trim() || undefined,
          categoryId: Number(general.categoryId),
          gender: general.gender,
          status,
          models,
        },
      });
      void qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Đã tạo sản phẩm", { description: item.name });
      router.replace(`/admin/items/${item.id}`);
    } catch (err) {
      toast.error("Không tạo được sản phẩm", { description: errorMessage(err) });
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Thông tin chung">
        <ItemGeneral value={general} onChange={setGeneral} errors={errors} showSlug={false} />
      </Panel>

      <Panel
        title="Màu sắc và size"
        action={
          <Button size="sm" variant="secondary" icon={<Plus />} onClick={() => setGroups((gs) => [...gs, newGroup()])}>
            Thêm màu
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <div key={g.key} className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-start gap-3">
                <ColorField
                  value={{ name: g.color, hex: g.colorHex }}
                  onChange={(v) => patchGroup(g.key, { color: v.name, colorHex: v.hex })}
                  error={errors[`g${g.key}.color`]}
                  className="w-72"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="text-label uppercase">Ảnh của màu này</span>
                  <ImagePicker value={g.images} onChange={(images) => patchGroup(g.key, { images })} />
                  {errors[`g${g.key}.images`] && <span className="text-body-sm text-danger">{errors[`g${g.key}.images`]}</span>}
                </div>
                {groups.length > 1 && (
                  <button type="button" aria-label="Xoá màu" onClick={() => setGroups((gs) => gs.filter((x) => x.key !== g.key))} className="mt-8 cursor-pointer p-2 text-ink-muted hover:text-danger">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-[1fr_1.4fr_1fr_32px] gap-2 text-label uppercase text-ink-muted">
                  <span>Size</span>
                  <span>Giá (₫)</span>
                  <span>Tồn kho</span>
                  <span />
                </div>
                {g.sizes.map((s) => (
                  <div key={s.key} className="grid grid-cols-[1fr_1.4fr_1fr_32px] items-start gap-2">
                    <Cell value={s.size} onChange={(v) => patchSize(g.key, s.key, { size: v })} placeholder="M" error={errors[`s${s.key}.size`]} />
                    <Cell value={s.price} onChange={(v) => patchSize(g.key, s.key, { price: v.replace(/\D/g, "") })} placeholder="199000" inputMode="numeric" error={errors[`s${s.key}.price`]} />
                    <Cell value={s.quantity} onChange={(v) => patchSize(g.key, s.key, { quantity: v.replace(/\D/g, "") })} inputMode="numeric" error={errors[`s${s.key}.quantity`]} />
                    <button
                      type="button"
                      aria-label="Bỏ size"
                      disabled={g.sizes.length === 1}
                      onClick={() => patchGroup(g.key, { sizes: g.sizes.filter((x) => x.key !== s.key) })}
                      className="flex h-10 cursor-pointer items-center justify-center text-ink-muted hover:text-danger disabled:invisible"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => patchGroup(g.key, { sizes: [...g.sizes, newSize(g.sizes.at(-1)?.price ?? "")] })}
                  className="flex w-fit cursor-pointer items-center gap-1 text-body-sm font-semibold text-primary hover:underline"
                >
                  <Plus className="size-4" />
                  Thêm size
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="flex flex-wrap gap-3">
        <Button loading={saving} onClick={() => submit("ACTIVE")}>
          Tạo và mở bán
        </Button>
        <Button variant="secondary" disabled={saving} onClick={() => submit("INACTIVE")}>
          Lưu ở trạng thái ẩn
        </Button>
      </div>
    </div>
  );
}

function Cell({
  value,
  onChange,
  error,
  placeholder,
  inputMode,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  inputMode?: "numeric";
}) {
  return (
    <div className="flex flex-col gap-1">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        aria-invalid={!!error}
        className="h-10 w-full rounded-sm border border-line-strong bg-surface px-3 text-body-sm tabular-nums outline-none focus:border-ink aria-invalid:border-danger"
      />
      {error && <span className="text-[12px] text-danger">{error}</span>}
    </div>
  );
}
