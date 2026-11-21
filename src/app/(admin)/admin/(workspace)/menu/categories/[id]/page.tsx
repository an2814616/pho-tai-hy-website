import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { CategoryForm } from "@/components/admin/menu/CategoryForm";
import { requireUser } from "@/server/auth/session";
import { getAdminCategory } from "@/server/dal/admin-menu";
import { deleteCategory, saveCategory } from "../../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Sửa danh mục" };

export default async function EditCategoryPage({
  params,
}: PageProps<"/admin/menu/categories/[id]">) {
  const { id } = await params;
  const [user, category] = await Promise.all([requireUser(), getAdminCategory(id)]);
  if (!category) notFound();

  const itemCount = category._count.items;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-2xl font-bold text-stone-900">Sửa danh mục: {category.nameVi}</h1>
        <CategoryForm
          action={saveCategory}
          initial={{
            id: category.id,
            nameVi: category.nameVi,
            nameEn: category.nameEn ?? "",
            slug: category.slug,
            isActive: category.isActive,
            layout: category.layout,
          }}
        />
      </div>

      {user.role === "ADMIN" && (
        <section className="max-w-2xl rounded-xl border border-red-100 bg-white p-4">
          <h2 className="mb-1 font-semibold text-stone-900">Xoá danh mục</h2>
          {itemCount > 0 ? (
            <p className="text-sm text-stone-600">
              Danh mục đang có {itemCount} món nên chưa xoá được. Muốn tạm ngưng thì bỏ chọn
              &ldquo;Hiện trên website&rdquo;.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm text-stone-600">Không thể hoàn tác.</p>
              <DeleteForm
                action={deleteCategory}
                id={category.id}
                confirmText={`Xoá danh mục "${category.nameVi}"? Không thể hoàn tác.`}
                label="Xoá danh mục"
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
