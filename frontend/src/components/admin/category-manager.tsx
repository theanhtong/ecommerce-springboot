"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, confirm, Input, toast } from "@/components/ui";
import { useCategories } from "@/hooks/use-admin";
import { api } from "@/lib/api/client";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import type { Category } from "@/lib/api/types";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { ErrorRow, Panel, Table, TableMessage, Td, Th } from "./admin-ui";

export function CategoryManager() {
  const qc = useQueryClient();
  const { data, isPending, error } = useCategories();
  const [editing, setEditing] = useState<Category | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [moving, setMoving] = useState(false);
  const [draft, setDraft] = useState<Category[] | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);

  const reset = () => {
    setEditing(null);
    setErrors({});
    setFormKey((k) => k + 1);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const slug = String(f.get("slug") ?? "").trim();
    const local: Record<string, string> = {};
    if (!name) local.name = "Vui lòng nhập tên danh mục.";
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      if (editing) {
        await api<Category>(`/categories/${editing.id}`, { method: "PUT", body: { name, slug: slug || undefined, sortOrder: editing.sortOrder } });
        toast.success("Đã cập nhật danh mục");
      } else {
        await api<Category>("/categories", { method: "POST", body: { name, sortOrder: Math.max(0, ...(data ?? []).map((c) => c.sortOrder ?? 0)) + 1 } });
        toast.success("Đã thêm danh mục");
      }
      reset();
      void qc.invalidateQueries({ queryKey: ["categories"] });
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const rows = draft ?? data;

  const drop = async (to: number) => {
    setFrom(null);
    setOver(null);
    if (!rows || from === null || from === to) return;
    const list = [...rows];
    const [picked] = list.splice(from, 1);
    list.splice(to, 0, picked);
    setDraft(list);
    setMoving(true);
    try {
      await Promise.all(
        list.map((c, i) =>
          c.sortOrder === i + 1 ? null : api<Category>(`/categories/${c.id}`, { method: "PUT", body: { name: c.name, slug: c.slug, sortOrder: i + 1 } }),
        ),
      );
    } catch (err) {
      toast.error("Không đổi được thứ tự", { description: errorMessage(err) });
    } finally {
      await qc.invalidateQueries({ queryKey: ["categories"] });
      setDraft(null);
      setMoving(false);
    }
  };

  const remove = async (c: Category) => {
    if (!(await confirm({ title: `Xoá danh mục "${c.name}"?`, description: "Chỉ xoá được danh mục không còn sản phẩm.", confirmText: "Xoá", danger: true }))) return;
    setDeleting(c.id);
    try {
      await api<void>(`/categories/${c.id}`, { method: "DELETE" });
      toast.success("Đã xoá danh mục");
      if (editing?.id === c.id) reset();
      void qc.invalidateQueries({ queryKey: ["categories"] });
    } catch (err) {
      toast.error("Không xoá được", { description: errorMessage(err) });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Table tableClassName="min-w-[480px]" className="xl:self-start">
        <thead>
          <tr>
            <Th className="w-12" aria-label="Kéo để đổi thứ tự" />
            <Th>Tên</Th>
            <Th>Slug</Th>
            <Th className="text-right">Thao tác</Th>
          </tr>
        </thead>
        <tbody>
          {isPending && <TableMessage colSpan={4}>Đang tải…</TableMessage>}
          {error && <ErrorRow colSpan={4} message={errorMessage(error)} />}
          {data?.length === 0 && <TableMessage colSpan={4}>Chưa có danh mục nào.</TableMessage>}
          {rows?.map((c, i) => (
            <tr
              key={c.id}
              draggable={!moving}
              onDragStart={(e) => {
                setFrom(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (from === null) return;
                e.preventDefault();
                if (over !== i) setOver(i);
              }}
              onDragEnd={() => {
                setFrom(null);
                setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                void drop(i);
              }}
              className={cn(
                editing?.id === c.id && "bg-primary-soft/40",
                over === i && from !== null && from !== i && (from < i ? "shadow-[inset_0_-2px_0_var(--primary)]" : "shadow-[inset_0_2px_0_var(--primary)]"),
                moving && "opacity-60",
              )}
            >
              <Td className="w-12 pr-0">
                <span title="Kéo để đổi thứ tự" className={cn("flex text-ink-muted", moving ? "cursor-progress" : "cursor-grab active:cursor-grabbing")}>
                  <GripVertical aria-hidden className="size-4" />
                </span>
              </Td>
              <Td className="font-semibold">{c.name}</Td>
              <Td className="text-ink-muted">{c.slug}</Td>
              <Td>
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditing(c);
                      setErrors({});
                      setFormKey((k) => k + 1);
                    }}
                  >
                    Sửa
                  </Button>
                  <Button size="sm" variant="secondary" disabled={deleting === c.id} onClick={() => remove(c)}>
                    Xoá
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Panel title={editing ? `Sửa "${editing.name}"` : "Thêm danh mục"} className="xl:self-start">
        <form key={formKey} noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
          <Input name="name" label="Tên" placeholder="Áo Polo" defaultValue={editing?.name} maxLength={100} error={errors.name} />
          {editing && <Input name="slug" label="Slug" defaultValue={editing.slug} maxLength={120} error={errors.slug} hint="Đổi slug sẽ đổi đường dẫn danh mục" />}
          {!editing && <p className="pb-4 text-body-sm text-ink-muted">Danh mục mới được thêm vào cuối danh sách. Kéo thả dòng trong bảng để đổi thứ tự.</p>}
          <div className="flex gap-3">
            <Button type="submit" loading={saving}>
              {editing ? "Lưu" : "Thêm"}
            </Button>
            {editing && (
              <Button type="button" variant="secondary" onClick={reset}>
                Huỷ
              </Button>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}

