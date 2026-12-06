import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { MenuItemForm } from "@/components/admin/menu/MenuItemForm";
import { requireUser } from "@/server/auth/session";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getAdminMenuItem, getCategoryOptions } from "@/server/dal/admin-menu";
import { deleteMenuItem, saveMenuItem } from "../../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Sửa món" };

export default async function EditMenuItemPage({ params }: PageProps<"/admin/menu/items/[id]">) {
  const { id } = await params;
  const [user, item, categories, images] = await Promise.all([
    requireUser(),
    getAdminMenuItem(id),
    getCategoryOptions(),
    getMediaOptions(),
  ]);
  if (!item) notFound();

  return (
    <div className="space-y-10">
      <div>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-stone-900">Sửa món: {item.nameVi}</h1>
          <Link
            href={`/thuc-don/${item.slug}`}
            target="_blank"
            className="text-sm font-medium text-red-700 hover:underline"
          >
            Xem trên website ↗
          </Link>
        </div>
        <MenuItemForm
          action={saveMenuItem}
          categories={categories}
          images={images}
          initial={{
            id: item.id,
            nameVi: item.nameVi,
            nameEn: item.nameEn ?? "",
            slug: item.slug,
            descriptionVi: item.descriptionVi,
            descriptionEn: item.descriptionEn ?? "",
            price: String(item.price),
            priceMax: item.priceMax ? String(item.priceMax) : "",
            categoryId: item.categoryId,
            imageId: item.imageId ?? "",
            isActive: item.isActive,
            isAvailable: item.isAvailable,
            isFeatured: item.isFeatured,
          }}
        />
      </div>

      {user.role === "ADMIN" && (
        <section className="max-w-3xl rounded-xl border border-red-100 bg-white p-4">
          <h2 className="mb-1 font-semibold text-stone-900">Xoá món</h2>
          <p className="mb-3 text-sm text-stone-600">
            Không thể hoàn tác. Muốn tạm ngưng bán thì bỏ chọn &ldquo;Hiện trên website&rdquo; hoặc
            &ldquo;Còn món&rdquo; thay vì xoá.
          </p>
          <DeleteForm
            action={deleteMenuItem}
            id={item.id}
            confirmText={`Xoá món "${item.nameVi}"? Không thể hoàn tác.`}
            label="Xoá món"
          />
        </section>
      )}
    </div>
  );
}
