"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, linkButtonClass, Select, Thumb } from "@/components/ui";
import { useAdminItems, useCategories } from "@/hooks/use-admin";
import { useDebounced } from "@/hooks/use-debounced";
import { errorMessage } from "@/lib/api/messages";
import type { AdminItemSummary, ItemStatus } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { cn, formatVnd } from "@/lib/utils";
import { AdminPageHeader, FilterTabs, Pager, SearchBox } from "./admin-ui";
import { columnHelper, DataTable } from "./data-table";

const columns = (() => {
  const h = columnHelper<AdminItemSummary>();
  return h.columns([
    h.accessor("name", {
      header: "Sản phẩm",
      cell: (c) => (
        <div className="flex items-center gap-3">
          <Thumb src={c.row.original.thumbnailUrl} alt={c.getValue()} className="w-9" />
          <span className="flex flex-col">
            <span className="font-semibold">{c.getValue()}</span>
            <span className="text-ink-muted">
              {c.row.original.activeModelCount}/{c.row.original.modelCount} phân loại đang bán
            </span>
          </span>
        </div>
      ),
    }),
    h.accessor("categoryName", { header: "Danh mục", meta: { className: "text-ink-muted" } }),
    h.accessor("status", { header: "Trạng thái", cell: (c) => (c.getValue() === "ACTIVE" ? <Badge tone="success">Đang bán</Badge> : <Badge>Đã ẩn</Badge>) }),
    h.display({
      id: "price",
      header: "Giá",
      cell: (c) => {
        const { minPrice, maxPrice } = c.row.original;
        return minPrice === null ? "—" : minPrice === maxPrice ? formatVnd(minPrice) : `${formatVnd(minPrice)} – ${formatVnd(maxPrice ?? minPrice)}`;
      },
      meta: { align: "right", className: "tabular-nums" },
    }),
    h.accessor("totalStock", {
      header: "Tồn kho",
      cell: (c) =>
        c.getValue() === 0 ? (
          <Badge tone="danger">Hết hàng</Badge>
        ) : c.getValue() <= 5 ? (
          <Badge tone="warning">{c.getValue()}</Badge>
        ) : (
          <span className="tabular-nums">{c.getValue()}</span>
        ),
      meta: { align: "right" },
    }),
    h.accessor("updatedAt", { header: "Cập nhật", cell: (c) => formatDate(c.getValue()), meta: { className: "text-ink-muted tabular-nums" } }),
    h.display({
      id: "actions",
      header: "Thao tác",
      cell: (c) => (
        <Link href={`/admin/items/${c.row.original.id}`} className={linkButtonClass()}>
          Xem
        </Link>
      ),
      meta: { align: "right" },
    }),
  ]);
})();

export function ItemsTable() {
  const [tab, setTab] = useState<ItemStatus | "ALL">("ALL");
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const q = useDebounced(search.trim());
  const categories = useCategories();
  const { data, isPending, error, isPlaceholderData } = useAdminItems({
    status: tab === "ALL" ? undefined : tab,
    categoryId: categoryId ? Number(categoryId) : undefined,
    q: q || undefined,
    page,
  });

  return (
    <>
      <AdminPageHeader
        title="Sản phẩm"
        description={data ? `${data.totalElements} sản phẩm` : undefined}
        actions={
          <Link href="/admin/items/new" className="inline-flex h-11 items-center rounded-sm bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
            Thêm sản phẩm
          </Link>
        }
      />
      <FilterTabs
        tabs={[
          { key: "ALL", label: "Tất cả" },
          { key: "ACTIVE", label: "Đang bán" },
          { key: "INACTIVE", label: "Đã ẩn" },
        ]}
        active={tab}
        onChange={(t) => {
          setTab(t);
          setPage(0);
        }}
        className="mb-4"
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(0);
          }}
          placeholder="Tìm theo tên sản phẩm"
        />
        <Select
          compact
          aria-label="Danh mục"
          className="w-48"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(0);
          }}
          options={[{ value: "", label: "Mọi danh mục" }, ...(categories.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))]}
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.content}
        getRowId={(i) => String(i.id)}
        loading={isPending}
        error={error ? errorMessage(error) : null}
        empty="Không có sản phẩm nào."
        className={cn("transition-opacity", isPlaceholderData && "opacity-60")}
      />
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
    </>
  );
}
