import type { Metadata } from "next";
import Link from "next/link";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { getAdminCategories } from "@/server/dal/admin-menu";
import { moveCategory } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thực đơn" };

export default async function AdminMenuPage() {
  const categories = await getAdminCategories();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Thực đơn</h1>
        <Link
          href="/admin/menu/categories/new"
          className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-200"
        >
          + Danh mục
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-stone-900">Danh mục</h2>
        {categories.length === 0 ? (
          <p className="text-stone-500">Chưa có danh mục nào.</p>
        ) : (
          <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
            {categories.map((category, index) => (
              <li key={category.id} className="flex items-center gap-3 px-4 py-3">
                <MoveButtons
                  moveUp={moveCategory.bind(null, category.id, "up")}
                  moveDown={moveCategory.bind(null, category.id, "down")}
                  isFirst={index === 0}
                  isLast={index === categories.length - 1}
                  label={category.nameVi}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-stone-900">
                    {category.nameVi}
                    {!category.isActive && (
                      <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-700">
                        Đang ẩn
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-stone-500">
                    {category.nameEn || "—"} · {category._count.items} món · #{category.slug}
                  </p>
                </div>
                <Link
                  href={`/admin/menu/categories/${category.id}`}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Sửa
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
