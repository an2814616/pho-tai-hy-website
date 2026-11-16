import type { Metadata } from "next";
import Link from "next/link";
import { primaryButtonClass, secondaryButtonClass, smallLinkButtonClass } from "@/components/admin/FormFields";
import { formatPrice } from "@/lib/i18n";
import { getAdminOptionGroups } from "@/server/dal/admin-menu";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Topping & tuỳ chọn" };

/** Danh sách nhóm tuỳ chọn món (topping / sở thích phục vụ – ADR 0004). */
export default async function OptionGroupsPage() {
  const groups = await getAdminOptionGroups();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Topping &amp; tuỳ chọn</h1>
          <p className="max-w-xl text-sm text-stone-500">
            Khách đặt món thuộc danh mục được gắn sẽ chọn thêm topping (có giá) hoặc sở thích (0đ, vd. Ít hành).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/menu" className={`${secondaryButtonClass} px-4 text-sm`}>
            ← Thực đơn
          </Link>
          <Link href="/admin/menu/options/new" className={`${primaryButtonClass} px-4 text-sm`}>
            + Thêm nhóm
          </Link>
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Chưa có nhóm tuỳ chọn nào. Ví dụ: nhóm &ldquo;Thêm topping&rdquo; (Thêm tái +15.000đ, Thêm bò viên +10.000đ) gắn
          cho danh mục Phở.
        </p>
      ) : (
        <ul className="space-y-3">
          {groups.map((group) => (
            <li key={group.id} data-option-group-row className="rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-semibold text-stone-900">
                    {group.nameVi}
                    {!group.isActive && (
                      <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                        Đang tắt
                      </span>
                    )}
                  </h2>
                  <p className="text-sm text-stone-500">
                    {group.maxSelect === null
                      ? "Chọn tuỳ ý"
                      : group.maxSelect === 1
                        ? "Chọn 1"
                        : `Chọn tối đa ${group.maxSelect}`}{" "}
                    ·{" "}
                    {group.categories.length > 0
                      ? group.categories.map((c) => c.nameVi).join(", ")
                      : "Chưa gắn danh mục"}
                  </p>
                </div>
                <Link href={`/admin/menu/options/${group.id}`} className={smallLinkButtonClass}>
                  Sửa
                </Link>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {group.options.map((option) => (
                  <li
                    key={option.id}
                    className={`rounded-full px-2.5 py-1 text-xs ring-1 ${
                      option.isAvailable
                        ? "bg-stone-50 text-stone-800 ring-stone-200"
                        : "bg-white text-stone-400 line-through ring-stone-200"
                    }`}
                  >
                    {option.nameVi}
                    {option.price > 0 && <span className="tabular-nums"> +{formatPrice(option.price, "vi")}</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
