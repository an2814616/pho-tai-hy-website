import type { Metadata } from "next";
import Link from "next/link";
import { BranchForm, type BranchFormValues } from "@/components/admin/branch/BranchForm";
import { SpecialDayForm } from "@/components/admin/branch/SpecialDayForm";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { addDays, describeInterval, formatMinute, formatShopDate, shopNow } from "@/lib/hours";
import { getAdminBranch } from "@/server/dal/admin-branch";
import { addSpecialDay, deleteSpecialDay, saveBranch } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Thông tin quán & giờ mở cửa" };

export default async function BranchSettingsPage() {
  const branch = await getAdminBranch();
  if (!branch) {
    return <p className="text-stone-600">Chưa có chi nhánh trong hệ thống. Hãy chạy <code>npm run db:seed</code>.</p>;
  }

  const initial: BranchFormValues = {
    name: branch.name,
    address: branch.address,
    phone: branch.phone,
    zaloPhone: branch.zaloPhone ?? "",
    googleMapsUrl: branch.googleMapsUrl ?? "",
    coordinates:
      branch.latitude != null && branch.longitude != null ? `${branch.latitude}, ${branch.longitude}` : "",
    hoursNoteVi: branch.hoursNoteVi ?? "",
    hoursNoteEn: branch.hoursNoteEn ?? "",
  };
  for (const d of [0, 1, 2, 3, 4, 5, 6]) {
    const day = branch.openingHours.find((h) => h.dayOfWeek === d);
    initial[`closed_${d}`] = day?.isClosed ?? false;
    initial[`opens_${d}`] = formatMinute(day?.opensMinute ?? 360);
    initial[`closes_${d}`] = formatMinute(day?.closesMinute ?? 1320);
  }
  const today = shopNow().date;

  return (
    <div className="space-y-10">
      <div>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-stone-900">Thông tin quán &amp; giờ mở cửa</h1>
          <Link href="/lien-he" target="_blank" className="text-sm font-medium text-red-700 hover:underline">
            Xem trang Liên hệ ↗
          </Link>
        </div>
        <BranchForm action={saveBranch} initial={initial} />
      </div>

      <section className="max-w-3xl">
        <h2 className="mb-1 text-lg font-semibold text-stone-900">Ngày nghỉ / đổi giờ</h2>
        <p className="mb-4 text-sm text-stone-600">
          Ngày lễ, Tết hoặc ngày đổi giờ. Những ngày này ghi đè giờ hằng tuần và hiện trên trang Liên hệ.
        </p>

        {branch.specialHours.length > 0 ? (
          <ul className="mb-6 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white" data-special-days="true">
            {branch.specialHours.map((day) => {
              const hours =
                day.isClosed || day.opensMinute === null || day.closesMinute === null
                  ? "Nghỉ cả ngày"
                  : describeInterval({ opens: day.opensMinute, closes: day.closesMinute }, "vi");
              return (
                <li key={day.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-medium text-stone-900">{formatShopDate(day.date, "vi")}</p>
                    <p className="text-sm text-stone-600">
                      {hours}
                      {day.noteVi ? ` · ${day.noteVi}` : ""}
                    </p>
                  </div>
                  <DeleteForm
                    action={deleteSpecialDay}
                    id={day.id}
                    confirmText={`Xoá ngày ${formatShopDate(day.date, "vi")}?`}
                    label="Xoá"
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mb-6 text-sm text-stone-500">Chưa có ngày nào sắp tới.</p>
        )}

        <SpecialDayForm action={addSpecialDay} minDate={today} maxDate={addDays(today, 366)} />
      </section>
    </div>
  );
}
