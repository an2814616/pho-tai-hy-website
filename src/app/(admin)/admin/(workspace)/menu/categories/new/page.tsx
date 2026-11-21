import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/menu/CategoryForm";
import { saveCategory } from "../../actions";

export const metadata: Metadata = { title: "Thêm danh mục" };

export default function NewCategoryPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-stone-900">Thêm danh mục</h1>
      <CategoryForm
        action={saveCategory}
        initial={{ nameVi: "", nameEn: "", slug: "", isActive: true, layout: "AUTO" }}
      />
    </div>
  );
}
