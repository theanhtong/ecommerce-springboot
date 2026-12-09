"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, confirm, Input, linkButtonClass, Modal, Switch, toast } from "@/components/ui";
import { PageState, Spinner } from "@/components/order/order-parts";
import { useAdminItem, useStockMovements } from "@/hooks/use-admin";
import { api, type ApiOptions } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import type { AdminItem, AdminModel, StockMovement, StockMovementReason } from "@/lib/api/types";
import { colorHex } from "@/lib/colors";
import { ColorField } from "./color-field";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPageHeader, Pager, Panel } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";
import { ImagePicker } from "./image-picker";
import { ItemGeneral, validateGeneral, type GeneralValue } from "./item-general";

const REASON: Record<StockMovementReason, string> = {
  ADMIN_ADJUST: "Nhập / điều chỉnh",
  ORDER_PLACED: "Đặt hàng",
  ORDER_CANCELLED: "Huỷ đơn",
  ORDER_RETURNED: "Trả hàng",
};

function useItemAction(id: number) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const run = async (tag: string, path: string, method: ApiOptions["method"], body: unknown, success?: string) => {
    setPending(tag);
    try {
      const item = await api<AdminItem>(`/admin/items/${id}${path}`, { method, body });
      qc.setQueryData(["admin", "item", id], item);
      void qc.invalidateQueries({ queryKey: ["admin", "items"] });
      void qc.invalidateQueries({ queryKey: ["admin", "stock", id] });
      void qc.invalidateQueries({ queryKey: ["admin", "low-stock"] });
      if (success) toast.success(success);
      return item;
    } catch (err) {
      toast.error(errorMessage(err));
      return null;
    } finally {
      setPending(null);
    }
  };
  return { run, pending };
}

function modelBody(m: AdminModel, patch: Partial<Pick<AdminModel, "price" | "status" | "images" | "colorHex">> = {}) {
  return {
    price: patch.price ?? m.price,
    sortOrder: m.sortOrder ?? 0,
    status: patch.status ?? m.status,
    colorHex: patch.colorHex ?? m.colorHex ?? undefined,
    images: patch.images ?? m.images,
  };
}

export function ItemEdit({ id }: { id: number }) {
  const { data: item, isPending, error } = useAdminItem(id);
  const { run, pending } = useItemAction(id);

  if (isPending) return <Spinner />;
  if (!item) return <PageState title="Không tải được sản phẩm" description={errorMessage(error)} />;
  const stock = item.models.reduce((s, m) => s + m.quantity, 0);
  const active = item.status === "ACTIVE";

  return (
    <>
      <Link href="/admin/items" className="mb-3 flex w-fit items-center gap-1 text-body-sm text-ink-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-4" />
        Sản phẩm
      </Link>
      <AdminPageHeader
        title={item.name}
        description={`${item.models.length} phân loại · tồn kho ${stock} · cập nhật ${formatDateTime(item.updatedAt)}`}
        actions={
          <>
            {active && (
              <Link href={`/products/${item.slug}`} target="_blank" className={linkButtonClass()}>
                <ExternalLink aria-hidden />
                Xem trên cửa hàng
              </Link>
            )}
            <Button
              size="sm"
              variant={active ? "secondary" : "primary"}
              loading={pending === "status"}
              onClick={() => run("status", "/status", "PATCH", { status: active ? "INACTIVE" : "ACTIVE" }, active ? "Đã ẩn sản phẩm" : "Đã mở bán sản phẩm")}
            >
              {active ? "Ẩn sản phẩm" : "Mở bán"}
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <GeneralPanel item={item} />
        <ModelsPanel item={item} />
        <StockPanel item={item} />
      </div>
    </>
  );
}

function GeneralPanel({ item }: { item: AdminItem }) {
  const { run, pending } = useItemAction(item.id);
  const initial = useMemo<GeneralValue>(
    () => ({ name: item.name, slug: item.slug, categoryId: String(item.category.id), gender: item.gender, description: item.description ?? "" }),
    [item],
  );
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);

  return (
    <Panel title="Thông tin chung">
      <ItemGeneral value={value} onChange={setValue} errors={errors} showSlug />
      <div className="flex gap-3">
        <Button
          disabled={!dirty}
          loading={pending === "general"}
          onClick={async () => {
            const e = validateGeneral(value);
            setErrors(e);
            if (Object.keys(e).length) return;
            const saved = await run(
              "general",
              "",
              "PUT",
              {
                name: value.name.trim(),
                slug: value.slug.trim() || undefined,
                categoryId: Number(value.categoryId),
                gender: value.gender,
                description: value.description.trim() || undefined,
              },
              "Đã lưu thông tin",
            );
            if (saved) setValue({ name: saved.name, slug: saved.slug, categoryId: String(saved.category.id), gender: saved.gender, description: saved.description ?? "" });
          }}
        >
          Lưu thông tin
        </Button>
        {dirty && (
          <Button variant="secondary" onClick={() => setValue(initial)}>
            Hoàn tác
          </Button>
        )}
      </div>
    </Panel>
  );
}

function ModelsPanel({ item }: { item: AdminItem }) {
  const groups = useMemo(() => {
    const map = new Map<string, AdminModel[]>();
    for (const m of item.models) map.set(m.color, [...(map.get(m.color) ?? []), m]);
    return [...map.entries()];
  }, [item.models]);
  const [adding, setAdding] = useState(false);

  return (
    <Panel
      title="Phân loại"
      action={
        <Button size="sm" variant="secondary" icon={<Plus />} onClick={() => setAdding(true)}>
          Thêm phân loại
        </Button>
      }
    >
      <Modal open={adding} onClose={() => setAdding(false)} title="Thêm phân loại">
        {adding && <AddModel item={item} onDone={() => setAdding(false)} />}
      </Modal>
      <div className="flex flex-col gap-4">
        {groups.map(([color, models]) => (
          <ColorGroup key={color} item={item} color={color} models={models} />
        ))}
      </div>
    </Panel>
  );
}

function ColorGroup({ item, color, models }: { item: AdminItem; color: string; models: AdminModel[] }) {
  const { run, pending } = useItemAction(item.id);
  const current = models[0]?.images ?? [];
  const [images, setImages] = useState(current);
  const changed = JSON.stringify(images) !== JSON.stringify(current);

  const hexTimer = useRef<number | undefined>(undefined);
  const saveHex = async (hex: string) => {
    for (const m of models) {
      const ok = await run("hex", `/models/${m.id}`, "PUT", modelBody(m, { colorHex: hex }));
      if (!ok) return;
    }
    toast.success(`Đã đổi mã màu ${color} thành ${hex.toUpperCase()}`);
  };

  const saveImages = async () => {
    if (images.length === 0) {
      toast.error("Mỗi phân loại cần ít nhất một ảnh.");
      return;
    }
    for (const m of models) {
      const ok = await run("images", `/models/${m.id}`, "PUT", modelBody(m, { images }));
      if (!ok) return;
    }
    toast.success(`Đã lưu ảnh màu ${color}`);
  };

  const stock = models.reduce((s, m) => s + m.quantity, 0);

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <label
            title="Đổi mã màu"
            className="relative size-6 shrink-0 cursor-pointer rounded-full border border-line-strong"
            style={{ background: colorHex(color, models[0]?.colorHex) }}
          >
            <span className="sr-only">Đổi mã màu {color}</span>
            <input
              type="color"
              defaultValue={colorHex(color, models[0]?.colorHex)}
              disabled={pending !== null || current.length === 0}
              onChange={(e) => {
                const hex = e.target.value;
                window.clearTimeout(hexTimer.current);
                hexTimer.current = window.setTimeout(() => void saveHex(hex), 500);
              }}
              className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
          </label>
          <span className="font-semibold">{color}</span>
        </div>
        <span className="text-body-sm text-ink-muted tabular-nums">
          {models.length} size · tồn {stock}
        </span>
      </div>

      <div className="flex flex-col gap-2 border-b border-line px-4 py-4">
        <ImagePicker value={images} onChange={setImages} />
        {current.length === 0 && !changed && <span className="text-body-sm text-warning">Chưa có ảnh: thêm ảnh trước khi sửa giá hoặc bật/tắt bán.</span>}
        {changed && (
          <div className="flex gap-2">
            <Button size="sm" loading={pending === "images"} onClick={saveImages}>
              Lưu ảnh cho {models.length} size
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setImages(current)}>
              Hoàn tác
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] table-fixed text-left text-body-sm">
          <colgroup>
            <col className="w-[20%]" />
            <col className="w-[18%]" />
            <col className="w-[14%]" />
            <col className="w-[12%]" />
            <col className="w-[12%]" />
            <col />
          </colgroup>
          <thead className="text-label uppercase text-ink-muted">
            <tr className="border-b border-line">
              <th className="h-10 px-4 font-semibold">Size</th>
              <th className="px-2 font-semibold">Giá (₫)</th>
              <th className="px-2 font-semibold">Tồn kho</th>
              <th className="px-2 font-semibold">Điều chỉnh</th>
              <th className="px-2 font-semibold">Đang bán</th>
              <th className="pr-4 text-right font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <ModelRow key={m.id} item={item} model={m} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ModelRow({ item, model: m }: { item: AdminItem; model: AdminModel }) {
  const { run, pending } = useItemAction(item.id);
  const [price, setPrice] = useState(String(m.price));
  const [stock, setStock] = useState<string | null>(null);
  const [adjust, setAdjust] = useState<string | null>(null);
  const stockChanged = stock !== null && stock !== "" && Number(stock) !== m.quantity;
  const priceChanged = Number(price) !== m.price && price !== "";
  const noImages = m.images.length === 0;

  const dirty = priceChanged || stockChanged;
  const delta = stockChanged ? Number(stock) - m.quantity : 0;

  const save = async () => {
    if (priceChanged) {
      if (noImages) {
        toast.error("Thêm ảnh cho màu này trước khi đổi giá.");
        return;
      }
      const ok = await run("save", `/models/${m.id}`, "PUT", modelBody(m, { price: Number(price) }));
      if (!ok) return;
    }
    if (stockChanged) {
      const ok = await run("save", `/models/${m.id}/stock`, "POST", { change: delta });
      if (!ok) return;
      setStock(null);
      setAdjust(null);
    }
    toast.success(`Đã lưu ${m.sku}`);
  };

  const reset = () => {
    setPrice(String(m.price));
    setStock(null);
    setAdjust(null);
  };

  const input = "h-9 rounded-sm border border-line-strong bg-surface px-2 tabular-nums outline-none focus:border-ink";

  return (
    <tr className={cn("border-b border-line last:border-0", dirty && "bg-primary-soft/30")}>
      <td className="h-14 px-4">
        <div className="flex flex-col">
          <span className="font-semibold">{m.size}</span>
          <span className="text-[12px] text-ink-muted tabular-nums">{m.sku}</span>
        </div>
      </td>
      <td className="px-2">
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && dirty && void save()}
          inputMode="numeric"
          aria-label={`Giá ${m.sku}`}
          className={cn(input, "w-32")}
        />
      </td>
      <td className="px-2">
        <div className="flex items-center gap-2">
          <input
            value={stock ?? String(m.quantity)}
            onChange={(e) => {
            setAdjust(null);
            setStock(e.target.value.replace(/\D/g, ""));
          }}
            onKeyDown={(e) => e.key === "Enter" && dirty && void save()}
            inputMode="numeric"
            aria-label={`Tồn kho ${m.sku}`}
            className={cn(input, "w-20 font-semibold", !stockChanged && (m.quantity === 0 ? "text-danger" : m.quantity <= 5 && "text-warning"))}
          />
        </div>
      </td>
      <td className="px-2">
        <input
          value={adjust ?? (stockChanged ? (delta > 0 ? `+${delta}` : String(delta)) : "")}
          onChange={(e) => {
            const v = e.target.value.replace(/[^\d+-]/g, "").replace(/(?!^)[+-]/g, "");
            setAdjust(v);
            const n = Number(v);
            setStock(v === "" || v === "-" || v === "+" || !Number.isInteger(n) ? null : String(Math.max(0, m.quantity + n)));
          }}
          onBlur={() => setAdjust(null)}
          onKeyDown={(e) => e.key === "Enter" && dirty && void save()}
          placeholder="+/−"
          aria-label={`Điều chỉnh tồn kho ${m.sku}`}
          className={cn(input, "w-20 font-semibold", stockChanged && (delta > 0 ? "text-success" : "text-danger"))}
        />
      </td>
      <td className="px-2">
        <Switch
          label={`Đang bán ${m.sku}`}
          checked={m.status === "ACTIVE"}
          disabled={pending !== null || noImages}
          title={noImages ? "Thêm ảnh trước" : undefined}
          onChange={(on) =>
            run("status", `/models/${m.id}`, "PUT", modelBody(m, { status: on ? "ACTIVE" : "INACTIVE" }), on ? `Đã mở bán ${m.sku}` : `Đã ẩn ${m.sku}`)
          }
        />
      </td>
      <td className="pr-4">
        <div className="flex justify-end gap-2">
          {dirty ? (
            <>
              <Button size="sm" loading={pending === "save"} disabled={pending !== null && pending !== "save"} onClick={save}>
                Lưu
              </Button>
              <Button size="sm" variant="secondary" disabled={pending !== null} onClick={reset}>
                Huỷ
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              disabled={pending !== null}
              loading={pending === "delete"}
              onClick={async () => {
                if (await confirm({ title: `Xoá phân loại ${m.color} / ${m.size}?`, description: "Phân loại đã có đơn hàng thì không xoá được, hãy tắt bán.", confirmText: "Xoá", danger: true }))
                  void run("delete", `/models/${m.id}`, "DELETE", undefined, "Đã xoá phân loại");
              }}
            >
              Xoá
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

function AddModel({ item, onDone }: { item: AdminItem; onDone: () => void }) {
  const { run, pending } = useItemAction(item.id);
  const [color, setColor] = useState("");
  const [hex, setHex] = useState<string | null>(null);
  const [size, setSize] = useState("");
  const [price, setPrice] = useState(item.models[0] ? String(item.models[0].price) : "");
  const [quantity, setQuantity] = useState("0");
  const existing = item.models.find((m) => m.color.toLowerCase() === color.trim().toLowerCase());
  const [images, setImages] = useState<string[]>([]);
  const useImages = existing && existing.images.length > 0 ? existing.images : images;

  const submit = async () => {
    if (!color.trim() || !size.trim() || price === "") {
      toast.error("Nhập đủ màu, size và giá");
      return;
    }
    if (useImages.length === 0) {
      toast.error("Cần ít nhất một ảnh cho phân loại");
      return;
    }
    const ok = await run(
      "add",
      "/models",
      "POST",
      {
        color: existing?.color ?? color.trim(),
        colorHex: (existing ? existing.colorHex : hex) ?? undefined,
        size: size.trim().toUpperCase(),
        price: Number(price),
        quantity: Number(quantity || 0),
        sortOrder: item.models.length,
        images: useImages,
      },
      "Đã thêm phân loại",
    );
    if (ok) onDone();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-3 gap-y-1 sm:grid-cols-3">
        <ColorField
          value={{ name: existing?.color === color.trim() ? existing.color : color, hex: existing ? (existing.colorHex ?? hex) : hex }}
          onChange={(v) => {
            setColor(v.name);
            setHex(v.hex);
          }}
          className="pb-4 sm:col-span-3"
        />
        <Input label="Size" value={size} onChange={(e) => setSize(e.target.value)} placeholder="XL" maxLength={10} />
        <Input label="Giá (₫)" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
        <Input label="Tồn kho" value={quantity} onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
      </div>
      {existing && existing.images.length > 0 ? (
        <p className="text-body-sm text-ink-muted">Dùng chung {existing.images.length} ảnh của màu {existing.color}.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-label uppercase">Ảnh</span>
          <ImagePicker value={images} onChange={setImages} />
        </div>
      )}
      <div className="-mx-6 -mb-5 flex justify-end gap-3 border-t border-line px-6 py-4">
        <Button variant="secondary" onClick={onDone}>
          Huỷ
        </Button>
        <Button loading={pending === "add"} onClick={submit}>
          Thêm phân loại
        </Button>
      </div>
    </div>
  );
}

const stockColumns = (() => {
  const h = columnHelper<StockMovement>();
  return h.columns([
    h.accessor("createdAt", { header: "Thời gian", cell: (c) => formatDateTime(c.getValue()), meta: { className: "text-ink-muted tabular-nums" } }),
    h.accessor("sku", { header: "SKU", meta: { className: "tabular-nums" } }),
    h.accessor("reason", { header: "Lý do", cell: (c) => REASON[c.getValue()] }),
    h.accessor("orderCode", {
      header: "Đơn hàng",
      cell: (c) =>
        c.getValue() ? (
          <Link href={`/admin/orders/${c.getValue()}`} className="tabular-nums hover:underline">
            {c.getValue()}
          </Link>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    }),
    h.accessor("change", {
      header: "Thay đổi",
      cell: (c) => <span className={c.getValue() > 0 ? "text-success" : "text-danger"}>{c.getValue() > 0 ? `+${c.getValue()}` : c.getValue()}</span>,
      meta: { align: "right", className: "font-semibold tabular-nums" },
    }),
  ]);
})();

function StockPanel({ item }: { item: AdminItem }) {
  const [page, setPage] = useState(0);
  const { data, isPending } = useStockMovements(item.id, page);
  return (
    <Panel title="Lịch sử kho">
      <DataTable
        columns={stockColumns}
        data={data?.content}
        getRowId={(m) => String(m.id)}
        loading={isPending}
        empty="Chưa có biến động kho."
        className="shadow-none"
      />
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
    </Panel>
  );
}
