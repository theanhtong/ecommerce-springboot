"use client";

import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Input, Select, Textarea, toast } from "@/components/ui";
import { formatDateTime, MOCK_CATEGORIES, MOCK_MODELS, MOCK_STOCK_MOVEMENTS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";
import { Panel, Table, Td, Th } from "./admin-ui";
import { LineThumb } from "./line-thumb";

const REASON: Record<string, string> = {
  ADMIN_ADJUST: "Nhập / điều chỉnh",
  ORDER_PLACED: "Đặt hàng",
  ORDER_CANCELLED: "Huỷ đơn",
  ORDER_RETURNED: "Trả hàng",
};

export function ItemForm({ mode }: { mode: "new" | "edit" }) {
  const demo = () => toast.info("Bản mẫu: chưa nối API");
  const edit = mode === "edit";
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Thông tin chung">
          <div className="grid gap-x-4 gap-y-1 md:grid-cols-2">
            <Input label="Tên sản phẩm" defaultValue={edit ? "Áo Thun Basic" : ""} placeholder="Áo Thun Basic" className="md:col-span-2" />
            <Input label="Slug" defaultValue={edit ? "ao-thun-basic" : ""} placeholder="Tự tạo từ tên nếu để trống" hint="Dùng trong đường dẫn /products/..." />
            <Select label="Danh mục" options={MOCK_CATEGORIES.map((c) => ({ value: String(c.id), label: c.name }))} />
            <Select
              label="Giới tính"
              options={[
                { value: "UNISEX", label: "Unisex" },
                { value: "MEN", label: "Nam" },
                { value: "WOMEN", label: "Nữ" },
              ]}
            />
            <Select
              label="Trạng thái"
              options={[
                { value: "ACTIVE", label: "Đang bán" },
                { value: "INACTIVE", label: "Ẩn" },
              ]}
            />
            <Textarea
              label="Mô tả"
              className="md:col-span-2"
              rows={5}
              defaultValue={edit ? "Chất liệu cotton 100%, form regular, mặc thoáng mát cả ngày." : ""}
            />
          </div>
        </Panel>

        <Panel
          title="Phân loại (màu, size, giá, tồn kho)"
          action={
            <Button size="sm" variant="secondary" onClick={demo} icon={<Plus />}>
              Thêm phân loại
            </Button>
          }
        >
          {edit ? (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead>
                  <tr className="border-y border-line bg-surface-muted text-label uppercase text-ink-muted">
                    <th className="h-10 px-5 font-semibold">SKU</th>
                    <th className="px-3 font-semibold">Màu</th>
                    <th className="px-3 font-semibold">Size</th>
                    <th className="px-3 text-right font-semibold">Giá</th>
                    <th className="px-3 text-right font-semibold">Tồn</th>
                    <th className="px-5 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_MODELS.map((m) => (
                    <tr key={m.id} className="border-b border-line last:border-b-0">
                      <td className="h-14 px-5 font-semibold tabular-nums">{m.sku}</td>
                      <td className="px-3">{m.color}</td>
                      <td className="px-3">{m.size}</td>
                      <td className="px-3 text-right tabular-nums">{formatVnd(m.price)}</td>
                      <td className="px-3 text-right">
                        {m.stock === 0 ? <Badge tone="danger">0</Badge> : <span className="tabular-nums">{m.stock}</span>}
                      </td>
                      <td className="px-5">
                        <div className="flex justify-end gap-3">
                          <button type="button" onClick={demo} className="cursor-pointer underline underline-offset-4">
                            Nhập kho
                          </button>
                          <button type="button" onClick={demo} className="cursor-pointer underline underline-offset-4">
                            Sửa
                          </button>
                          <button type="button" aria-label="Xoá phân loại" onClick={demo} className="cursor-pointer text-ink-muted hover:text-danger">
                            <Trash2 aria-hidden className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-body-sm text-ink-muted">Lưu sản phẩm trước, sau đó thêm các phân loại màu và size.</p>
          )}
        </Panel>

        {edit && (
          <Panel title="Lịch sử kho">
            <Table className="-mx-px border-0 shadow-none">
              <thead>
                <tr>
                  <Th>Thời gian</Th>
                  <Th>SKU</Th>
                  <Th>Lý do</Th>
                  <Th>Đơn hàng</Th>
                  <Th className="text-right">Thay đổi</Th>
                </tr>
              </thead>
              <tbody>
                {MOCK_STOCK_MOVEMENTS.map((m) => (
                  <tr key={m.id}>
                    <Td className="text-ink-muted tabular-nums">{formatDateTime(m.createdAt)}</Td>
                    <Td className="tabular-nums">{m.sku}</Td>
                    <Td>{REASON[m.reason]}</Td>
                    <Td className="tabular-nums text-ink-muted">{m.orderCode ?? "—"}</Td>
                    <Td className={`text-right font-semibold tabular-nums ${m.change > 0 ? "text-success" : "text-danger"}`}>
                      {m.change > 0 ? `+${m.change}` : m.change}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Panel>
        )}
      </div>

      <div className="flex flex-col gap-6 xl:sticky xl:top-8 xl:self-start">
        <Panel title="Hình ảnh">
          <div className="grid grid-cols-3 gap-2">
            {(edit ? ["Xanh", "Đen", "Xanh"] : []).map((c, i) => (
              <LineThumb key={i} color={c} className="w-full" />
            ))}
            <button
              type="button"
              onClick={demo}
              className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-line-strong text-body-sm text-ink-muted hover:border-ink hover:text-ink"
            >
              <ImagePlus aria-hidden className="size-5" />
              Tải ảnh
            </button>
          </div>
          <p className="text-body-sm text-ink-muted">JPG, PNG hoặc WebP, tối đa 5MB mỗi ảnh.</p>
        </Panel>
        <div className="flex flex-col gap-3">
          <Button block onClick={demo}>
            {edit ? "Lưu thay đổi" : "Tạo sản phẩm"}
          </Button>
          {edit && (
            <Button block variant="secondary" onClick={demo}>
              Ẩn sản phẩm
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
