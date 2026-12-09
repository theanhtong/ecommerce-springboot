import type { Metadata } from "next";
import { CategoryManager } from "@/components/template/category-manager";
import { AdminPageHeader } from "@/components/template/admin-ui";

export const metadata: Metadata = { title: "Danh mục" };

export default function CategoriesPage() {
  return (
    <>
      <AdminPageHeader title="Danh mục" description="Thứ tự hiển thị trên thanh danh mục của trang chủ" />
      <CategoryManager />
    </>
  );
}
