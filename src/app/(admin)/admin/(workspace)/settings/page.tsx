import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/server/auth/session";

/** Trang CMS đọc phiên lúc request. */
export const instant = false;

export const metadata: Metadata = { title: "Cấu hình" };

const SECTIONS = [
  {
    href: "/admin/settings/ordering",
    title: "Đặt hàng online",
    description: "Bật / tắt nhận đơn trên website, giao tận nơi, ghi chú vùng giao và phí giao.",
  },
  {
    href: "/admin/settings/site",
    title: "Nội dung website",
    description: "Tiêu đề và ảnh trang chủ, câu chuyện của quán, mạng xã hội, mô tả khi chia sẻ link.",
  },
  {
    href: "/admin/settings/branch",
    title: "Thông tin quán & giờ mở cửa",
    description: "Địa chỉ, số điện thoại, Zalo, link bản đồ, giờ mở cửa từng thứ và ngày nghỉ lễ.",
  },
] as const;

/** Chỉ ADMIN (chủ quán). */
export default async function SettingsPage() {
  await requireRole("ADMIN");
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-stone-900">Cấu hình</h1>
      <ul className="grid max-w-3xl gap-3">
        {SECTIONS.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              className="block rounded-xl border border-stone-200 bg-white p-4 hover:border-red-300"
            >
              <span className="block font-semibold text-stone-900">{section.title}</span>
              <span className="block text-sm text-stone-600">{section.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
