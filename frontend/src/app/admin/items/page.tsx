import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { LineThumb } from "@/components/template/line-thumb";
import { AdminPageHeader, FilterTabs, Table, Td, Th } from "@/components/template/admin-ui";
import { Badge } from "@/components/ui";
import { formatDate, MOCK_ADMIN_ITEMS } from "@/lib/mock";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Sản phẩm" };

export default function AdminItemsPage() {
  const active = MOCK_ADMIN_ITEMS.filter((i) => i.status === "ACTIVE").length;
  return (
    <>
      <AdminPageHeader
        title="Sản phẩm"
        description={`${MOCK_ADMIN_ITEMS.length} sản phẩm`}
        actions={
          <Link href="/admin/items/new" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary">
            Thêm sản phẩm
          </Link>
        }
      />
      <FilterTabs
        active={0}
        items={[
          { label: "Tất cả", count: MOCK_ADMIN_ITEMS.length },
          { label: "Đang bán", count: active },
          { label: "Đã ẩn", count: MOCK_ADMIN_ITEMS.length - active },
        ]}
      />
      <div className="relative mb-4 flex max-w-sm items-center">
        <Search aria-hidden className="pointer-events-none absolute left-3 size-[18px] text-ink-muted" />
        <input
          type="search"
          placeholder="Tìm theo tên sản phẩm"
          className="h-10 w-full rounded-sm border border-line-strong bg-surface pl-10 pr-3 text-body-sm outline-none placeholder:text-ink-muted"
        />
      </div>
      <Table>
        <thead>
          <tr>
            <Th>Sản phẩm</Th>
            <Th>Danh mục</Th>
            <Th>Trạng thái</Th>
            <Th className="text-right">Giá</Th>
            <Th className="text-right">Tồn kho</Th>
            <Th>Cập nhật</Th>
          </tr>
        </thead>
        <tbody>
          {MOCK_ADMIN_ITEMS.map((item) => (
            <tr key={item.id} className="hover:bg-surface-muted/60">
              <Td>
                <Link href={`/admin/items/${item.id}`} className="flex items-center gap-3">
                  <LineThumb color="Xám" className="w-9" />
                  <span className="flex flex-col">
                    <span className="font-semibold hover:underline">{item.name}</span>
                    <span className="text-ink-muted">{item.modelCount} phân loại</span>
                  </span>
                </Link>
              </Td>
              <Td className="text-ink-muted">{item.categoryName}</Td>
              <Td>{item.status === "ACTIVE" ? <Badge tone="success">Đang bán</Badge> : <Badge>Đã ẩn</Badge>}</Td>
              <Td className="text-right tabular-nums">
                {item.minPrice === item.maxPrice ? formatVnd(item.minPrice) : `${formatVnd(item.minPrice)} – ${formatVnd(item.maxPrice)}`}
              </Td>
              <Td className="text-right">
                {item.totalStock === 0 ? (
                  <Badge tone="danger">Hết hàng</Badge>
                ) : item.totalStock <= 5 ? (
                  <Badge tone="warning">{item.totalStock}</Badge>
                ) : (
                  <span className="tabular-nums">{item.totalStock}</span>
                )}
              </Td>
              <Td className="text-ink-muted tabular-nums">{formatDate(item.updatedAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
