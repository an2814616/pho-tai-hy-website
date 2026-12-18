import type { Metadata } from "next";
import Link from "next/link";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { primaryButtonClass, secondaryButtonClass, smallLinkButtonClass } from "@/components/admin/FormFields";
import { FlagToggle } from "@/components/admin/menu/FlagToggle";
import { CategoryCollapse, FilterRow, MenuListTools } from "@/components/admin/menu/MenuListTools";
import { formatPrice } from "@/lib/i18n";
import { getAdminMenu, type AdminMenuCategory } from "@/server/dal/admin-menu";
import { moveCategory, moveMenuItem, setMenuItemFlag } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thực đơn" };

const linkButton = smallLinkButtonClass;

export default async function AdminMenuPage() {
  const categories = await getAdminMenu();
  const itemCount = categories.reduce((sum, c) => sum + c.items.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Thực đơn</h1>
          <p className="text-sm text-stone-500">
            {categories.length} danh mục · {itemCount} món. Bấm vào nhãn để bật/tắt nhanh (vd. Hết món).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/menu/options" className={`${secondaryButtonClass} px-4 text-sm`}>
            Topping &amp; tuỳ chọn
          </Link>
          <Link href="/admin/menu/categories/new" className={`${secondaryButtonClass} px-4 text-sm`}>
            + Danh mục
          </Link>
          {categories.length > 0 && (
            <Link href="/admin/menu/items/new" className={`${primaryButtonClass} px-4 text-sm`}>
              + Thêm món
            </Link>
          )}
        </div>
      </div>

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Chưa có danh mục nào. Hãy thêm danh mục trước.
        </p>
      ) : (
        <MenuListTools
          categories={categories.map((c) => ({ id: c.id, name: c.nameVi, items: c.items.map((i) => i.nameVi) }))}
        >
          {categories.map((category, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              isFirst={index === 0}
              isLast={index === categories.length - 1}
            />
          ))}
        </MenuListTools>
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
    <CategoryCollapse
      id={category.id}
      name={category.nameVi}
      itemNames={category.items.map((i) => i.nameVi)}
      header={
        <>
          <div className="hidden group-data-[sorting=on]/menu:block">
            <MoveButtons
              moveUp={moveCategory.bind(null, category.id, "up")}
              moveDown={moveCategory.bind(null, category.id, "down")}
              isFirst={isFirst}
              isLast={isLast}
              label={category.nameVi}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-stone-900">
              {category.nameVi}
              {!category.isActive && (
                <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-normal text-stone-700">
                  Đang ẩn
                </span>
              )}
            </h2>
            <p className="truncate text-xs text-stone-500">
              {category.items.length} món
            </p>
          </div>
          <Link href={`/admin/menu/items/new?category=${category.id}`} className={linkButton}>
            + Món
          </Link>
          <Link href={`/admin/menu/categories/${category.id}`} className={linkButton}>
            Sửa
          </Link>
        </>
      }
    >
      {category.items.length === 0 ? (
        <p className="px-4 py-4 text-sm text-stone-500">Chưa có món nào.</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {category.items.map((item, index) => (
            <FilterRow
              key={item.id}
              name={item.nameVi}
              className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3"
            >
              <div className="hidden group-data-[sorting=on]/menu:block">
                <MoveButtons
                  moveUp={moveMenuItem.bind(null, item.id, "up")}
                  moveDown={moveMenuItem.bind(null, item.id, "down")}
                  isFirst={index === 0}
                  isLast={index === category.items.length - 1}
                  label={item.nameVi}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${item.isActive ? "text-stone-900" : "text-stone-400"}`}>
                  {item.isFeatured && (
                    <span title="Món nổi bật" className="mr-1 text-amber-600">
                      ★<span className="sr-only"> Nổi bật:</span>
                    </span>
                  )}
                  {item.nameVi}
                  {!item.isActive && <span className="ml-2 text-xs font-normal">(đang ẩn khỏi web)</span>}
                </p>
                <p className="text-sm tabular-nums text-stone-600">{formatPrice(item.price, "vi")}</p>
              </div>
              {/* Việc hằng ngày: Còn / Hết món. Ẩn khỏi web và ★ Nổi bật chỉnh trong form Sửa món. */}
              <div className="shrink-0">
                <FlagToggle
                  action={setMenuItemFlag.bind(null, item.id, "isAvailable", !item.isAvailable)}
                  on={item.isAvailable}
                  onLabel="Còn món"
                  offLabel="Hết món"
                  offTone="warning"
                  itemName={item.nameVi}
                />
              </div>
              <Link href={`/admin/menu/items/${item.id}`} className={linkButton}>
                Sửa
              </Link>
            </FilterRow>
          ))}
        </ul>
      )}
    </CategoryCollapse>
  );
}
