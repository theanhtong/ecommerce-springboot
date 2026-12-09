"use client";

import type { ReactNode } from "react";
import { createColumnHelper, tableFeatures, useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { ErrorRow, Table, TableMessage, Td, Th } from "./admin-ui";

export interface AdminColumnMeta {
  align?: "right";
  className?: string;
  headerClassName?: string;
}

export const adminTableFeatures = tableFeatures({ columnMeta: {} as AdminColumnMeta });
export type AdminTableFeatures = typeof adminTableFeatures;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AdminColumns<T extends RowData> = ColumnDef<AdminTableFeatures, T, any>[];

export function columnHelper<T extends RowData>() {
  return createColumnHelper<AdminTableFeatures, T>();
}

const NO_ROWS: never[] = [];

export function DataTable<T extends RowData>({
  columns,
  data,
  getRowId,
  loading,
  error,
  empty = "Không có dữ liệu.",
  className,
  tableClassName,
  rowClassName,
}: {
  columns: AdminColumns<T>;
  data: T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  empty?: ReactNode;
  className?: string;
  tableClassName?: string;
  rowClassName?: (row: T) => string | undefined;
}) {
  const table = useTable({
    features: adminTableFeatures,
    columns,
    data: data ?? (NO_ROWS as T[]),
    getRowId: (row) => getRowId(row),
  });
  const span = columns.length;
  const rows = table.getRowModel().rows;

  return (
    <Table className={className} tableClassName={tableClassName}>
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id}>
            {group.headers.map((header) => {
              const meta = header.column.columnDef.meta;
              return (
                <Th key={header.id} className={cn(meta?.align === "right" && "text-right", meta?.headerClassName)}>
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </Th>
              );
            })}
          </tr>
        ))}
      </thead>
      <tbody>
        {loading && !data && <TableMessage colSpan={span}>Đang tải…</TableMessage>}
        {error && !data && <ErrorRow colSpan={span} message={error} />}
        {data && rows.length === 0 && <TableMessage colSpan={span}>{empty}</TableMessage>}
        {rows.map((row) => (
          <tr key={row.id} className={cn("hover:bg-surface-muted/40", rowClassName?.(row.original))}>
            {row.getAllCells().map((cell) => {
              const meta = cell.column.columnDef.meta;
              return (
                <Td key={cell.id} className={cn(meta?.align === "right" && "text-right", meta?.className)}>
                  <table.FlexRender cell={cell} />
                </Td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
