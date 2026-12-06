import type { Metadata } from "next";
import Link from "next/link";
import { MenuItemForm } from "@/components/admin/menu/MenuItemForm";
import { getMediaOptions } from "@/server/dal/admin-media";
import { getCategoryOptions } from "@/server/dal/admin-menu";
import { saveMenuItem } from "../../actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thêm món" };

export default async function NewMenuItemPage({ searchParams }: PageProps<"/admin/menu/items/new">) {
  const [{ category }, categories, images] = await Promise.all([
    searchParams,
    getCategoryOptions(),
    getMediaOptions(),
  ]);
  const preselected =
    typeof category === "string" && categories.some((c) => c.id === category) ? category : "";

  if (categories.length === 0) {
    return (
      <p className="text-stone-600">
        Cần tạo danh mục trước.{" "}
        <Link href="/admin/menu/categories/new" className="font-medium text-red-700 underline">
          Thêm danh mục
        </Link>
      </p>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-stone-900">Thêm món</h1>
      <MenuItemForm
        action={saveMenuItem}
        categories={categories}
        images={images}
        initial={{
          nameVi: "",
          nameEn: "",
          slug: "",
          descriptionVi: "",
          descriptionEn: "",
          price: "",
          priceMax: "",
          categoryId: preselected,
          imageId: "",
          isActive: true,
          isAvailable: true,
          isFeatured: false,
        }}
      />
    </div>
  );
}
