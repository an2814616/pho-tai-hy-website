import type { Metadata } from "next";
import Link from "next/link";
import { OrderingSettingForm } from "@/components/admin/site/OrderingSettingForm";
import { getAdminOrderingSetting } from "@/server/dal/admin-site";
import { isMapsConfigured } from "@/server/maps/google";
import { readShopOrigin } from "@/server/orders/pricing";
import { saveOrderingSetting } from "./actions";

/** Trang CMS đọc DB + phiên lúc request: cho phép chặn chờ khi chuyển trang. */
export const instant = false;

export const metadata: Metadata = { title: "Đặt hàng online" };

/** Chỉ ADMIN (DAL gọi `requireRole`). */
export default async function OrderingSettingsPage() {
  const [setting, origin] = await Promise.all([getAdminOrderingSetting(), readShopOrigin()]);
  const readiness = {
    shopLocation: origin !== null,
    apiKey: isMapsConfigured(),
    mapKey: Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-stone-900">Đặt hàng online</h1>
        <Link href="/admin/orders" className="text-sm font-medium text-red-700 hover:underline">
          Xem đơn hàng →
        </Link>
      </div>

      <div className="max-w-3xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="mb-2 font-semibold">Trước khi bật nhận đơn, kiểm tra:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Có người trực trang Đơn hàng trong giờ mở cửa và gọi xác nhận khách.</li>
          <li>Giờ mở cửa trong “Thông tin quán &amp; giờ mở cửa” đúng – web chỉ nhận đơn khi quán đang mở.</li>
          <li>Chính sách quyền riêng tư đã có mục đặt hàng và đã được người có chuyên môn rà lại.</li>
          <li>Đã hỏi kế toán / luật sư về thủ tục thông báo website thương mại điện tử với Bộ Công Thương.</li>
        </ul>
      </div>

      {setting ? (
        <OrderingSettingForm
          action={saveOrderingSetting}
          initial={{
            orderingEnabled: setting.orderingEnabled,
            deliveryEnabled: setting.deliveryEnabled,
            deliveryNoteVi: setting.deliveryNoteVi ?? "",
            deliveryNoteEn: setting.deliveryNoteEn ?? "",
            deliveryFeePerKm: String(setting.deliveryFeePerKm),
            deliveryMaxKm: String(setting.deliveryMaxMeters / 1000).replace(".", ","),
            deliveryMinFee: setting.deliveryMinFee === null ? "" : String(setting.deliveryMinFee),
            freeDeliveryFrom: setting.freeDeliveryFrom === null ? "" : String(setting.freeDeliveryFrom),
            surchargeAmount: String(setting.surchargeAmount),
            surchargeLabelVi: setting.surchargeLabelVi ?? "",
            surchargeLabelEn: setting.surchargeLabelEn ?? "",
            autoCancelMinutes: String(setting.autoCancelMinutes),
          }}
          readiness={readiness}
        />
      ) : (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-stone-600">
          Chưa có nội dung website.{" "}
          <Link href="/admin/settings/site" className="font-medium text-red-700 underline">
            Lưu mục “Nội dung website”
          </Link>{" "}
          trước rồi quay lại đây.
        </p>
      )}
    </div>
  );
}
