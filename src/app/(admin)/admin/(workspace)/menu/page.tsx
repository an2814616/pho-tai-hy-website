import type { Metadata } from "next";
import Link from "next/link";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { FlagToggle } from "@/components/admin/menu/FlagToggle";
import { formatPrice } from "@/lib/i18n";
import { getAdminMenu, type AdminMenuCategory } from "@/server/dal/admin-menu";
import { moveCategory, moveMenuItem, setMenuItemFlag } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thực đơn" };

const linkButton =
  "rounded-lg px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 whitespace-nowrap";

export default async function AdminMenuPage() {
  const categories = await getAdminMenu();
  const itemCount = categories.reduce((sum, c) => sum + c.items.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Thực đơn</h1>
          <p className="text-sm text-stone-500">
            {categories.length} danh mục · {itemCount} món. Bấm vào nhãn để bật/tắt nhanh.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/menu/categories/new"
            className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-200"
          >
            + Danh mục
          </Link>
          {categories.length > 0 && (
            <Link
              href="/admin/menu/items/new"
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
            >
              + Thêm món
            </Link>
          )}
        </div>
      </div>

      {categories.length === 0 ? (
        <p className="text-stone-500">Chưa có danh mục nào. Hãy thêm danh mục trước.</p>
      ) : (
        categories.map((category, index) => (
          <CategoryCard
            key={category.id}
            category={category}
            isFirst={index === 0}
            isLast={index === categories.length - 1}
          />
        ))
      )}
    </div>
  );
}

function CategoryCard({
  category,
  isFirst,
  isLast,
}: {
  category: AdminMenuCategory;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <section
      aria-label={`Danh mục ${category.nameVi}`}
      className="overflow-hidden rounded-xl border border-stone-200 bg-white"
    >
      <div data-category-row className="flex items-center gap-3 border-b border-stone-200 bg-stone-50 px-4 py-3">
        <MoveButtons
          moveUp={moveCategory.bind(null, category.id, "up")}
          moveDown={moveCategory.bind(null, category.id, "down")}
          isFirst={isFirst}
          isLast={isLast}
          label={category.nameVi}
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">
            {category.nameVi}
            {!category.isActive && (
              <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-normal text-stone-700">
                Đang ẩn
              </span>
            )}
          </h2>
          <p className="truncate text-xs text-stone-500">
            {category.nameEn || "—"} · {category.items.length} món · #{category.slug}
          </p>
        </div>
        <Link href={`/admin/menu/items/new?category=${category.id}`} className={linkButton}>
          + Món
        </Link>
        <Link href={`/admin/menu/categories/${category.id}`} className={linkButton}>
          Sửa
        </Link>
      </div>

      {category.items.length === 0 ? (
        <p className="px-4 py-4 text-sm text-stone-500">Chưa có món nào.</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {category.items.map((item, index) => (
            <li key={item.id} data-item-row className="flex flex-wrap items-center gap-3 px-4 py-3">
              <MoveButtons
                moveUp={moveMenuItem.bind(null, item.id, "up")}
                moveDown={moveMenuItem.bind(null, item.id, "down")}
                isFirst={index === 0}
                isLast={index === category.items.length - 1}
                label={item.nameVi}
              />
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${item.isActive ? "text-stone-900" : "text-stone-400 line-through"}`}>
                  {item.nameVi}
                </p>
                <p className="text-sm text-stone-600">{formatPrice(item.price, "vi")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <FlagToggle
                  action={setMenuItemFlag.bind(null, item.id, "isActive", !item.isActive)}
                  on={item.isActive}
                  onLabel="Đang hiện"
                  offLabel="Đang ẩn"
                  itemName={item.nameVi}
                />
                <FlagToggle
                  action={setMenuItemFlag.bind(null, item.id, "isAvailable", !item.isAvailable)}
                  on={item.isAvailable}
                  onLabel="Còn món"
                  offLabel="Hết món"
                  itemName={item.nameVi}
                />
                <FlagToggle
                  action={setMenuItemFlag.bind(null, item.id, "isFeatured", !item.isFeatured)}
                  on={item.isFeatured}
                  onLabel="★ Nổi bật"
                  offLabel="☆ Thường"
                  itemName={item.nameVi}
                />
              </div>
              <Link href={`/admin/menu/items/${item.id}`} className={linkButton}>
                Sửa
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
