"use client";

import { Button, Input, toast } from "@/components/ui";
import { MOCK_CATEGORIES } from "@/lib/mock";
import { Panel, Table, Td, Th } from "./admin-ui";

export function CategoryManager() {
  const demo = () => toast.info("Bản mẫu: chưa nối API");
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Table>
        <thead>
          <tr>
            <Th className="w-20">Thứ tự</Th>
            <Th>Tên</Th>
            <Th>Slug</Th>
            <Th className="text-right">Sản phẩm</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {MOCK_CATEGORIES.map((c) => (
            <tr key={c.id}>
              <Td className="tabular-nums text-ink-muted">{c.sortOrder}</Td>
              <Td className="font-semibold">{c.name}</Td>
              <Td className="text-ink-muted">{c.slug}</Td>
              <Td className="text-right tabular-nums">{c.itemCount}</Td>
              <Td>
                <div className="flex justify-end gap-4">
                  <button type="button" onClick={demo} className="cursor-pointer underline underline-offset-4">
                    Sửa
                  </button>
                  <button type="button" onClick={demo} className="cursor-pointer text-danger underline underline-offset-4">
                    Xoá
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Panel title="Thêm danh mục" className="xl:self-start">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            demo();
          }}
          className="flex flex-col gap-1"
        >
          <Input label="Tên" placeholder="Áo Polo" />
          <Input label="Slug" placeholder="ao-polo" hint="Để trống sẽ tự tạo từ tên" />
          <Input label="Thứ tự" type="number" defaultValue={MOCK_CATEGORIES.length} />
          <Button type="submit" className="self-start">
            Thêm
          </Button>
        </form>
      </Panel>
    </div>
  );
}
