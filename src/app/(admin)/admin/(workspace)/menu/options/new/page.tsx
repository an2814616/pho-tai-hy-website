import type { Metadata } from "next";
import { OptionGroupForm } from "@/components/admin/menu/OptionGroupForm";
import { getAdminCategories } from "@/server/dal/admin-menu";
import { saveOptionGroup } from "../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thêm nhóm tuỳ chọn" };

export default async function NewOptionGroupPage() {
  const categories = await getAdminCategories();
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-stone-900">Thêm nhóm tuỳ chọn</h1>
      <OptionGroupForm
        action={saveOptionGroup}
        categories={categories.map((c) => ({ id: c.id, nameVi: c.nameVi }))}
        initial={{ nameVi: "", nameEn: "", maxSelect: "", isActive: true, categoryIds: [], options: [] }}
      />
    </div>
  );
}
