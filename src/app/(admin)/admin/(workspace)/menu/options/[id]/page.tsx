import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { OptionGroupForm } from "@/components/admin/menu/OptionGroupForm";
import { requireUser } from "@/server/auth/session";
import { getAdminCategories, getAdminOptionGroup } from "@/server/dal/admin-menu";
import { deleteOptionGroup, saveOptionGroup } from "../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Sửa nhóm tuỳ chọn" };

export default async function EditOptionGroupPage({ params }: PageProps<"/admin/menu/options/[id]">) {
  const { id } = await params;
  const [user, group, categories] = await Promise.all([requireUser(), getAdminOptionGroup(id), getAdminCategories()]);
  if (!group) notFound();

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-2xl font-bold text-stone-900">Sửa nhóm: {group.nameVi}</h1>
        <OptionGroupForm
          action={saveOptionGroup}
          categories={categories.map((c) => ({ id: c.id, nameVi: c.nameVi }))}
          initial={{
            id: group.id,
            nameVi: group.nameVi,
            nameEn: group.nameEn ?? "",
            maxSelect: group.maxSelect === null ? "" : String(group.maxSelect),
            isActive: group.isActive,
            categoryIds: group.categories.map((c) => c.id),
            options: group.options.map((o) => ({
              id: o.id,
              nameVi: o.nameVi,
              nameEn: o.nameEn ?? "",
              price: String(o.price),
              isAvailable: o.isAvailable,
            })),
          }}
        />
      </div>

      {user.role === "ADMIN" && (
        <section className="max-w-2xl rounded-xl border border-red-100 bg-white p-4">
          <h2 className="mb-1 font-semibold text-stone-900">Xoá nhóm tuỳ chọn</h2>
          <p className="mb-3 text-sm text-stone-600">
            Khách sẽ không thấy nhóm này nữa. Đơn đã đặt vẫn giữ nguyên topping. Không thể hoàn tác – muốn tạm ngưng thì
            bỏ chọn &ldquo;Đang dùng&rdquo;.
          </p>
          <DeleteForm
            action={deleteOptionGroup}
            id={group.id}
            confirmText={`Xoá nhóm "${group.nameVi}" và các lựa chọn?`}
          />
        </section>
      )}
    </div>
  );
}
