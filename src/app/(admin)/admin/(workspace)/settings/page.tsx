import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconHome, IconNews, IconReceipt } from "@/components/admin/icons";
import { requireRole } from "@/server/auth/session";

/** Trang CMS đọc phiên lúc request. */
export const instant = false;

export const metadata: Metadata = { title: "Cấu hình" };

const SECTIONS = [
  {
    href: "/admin/settings/ordering",
    title: "Đặt hàng online",
    Icon: IconReceipt,
    description: "Bật / tắt nhận đơn trên website, giao tận nơi, ghi chú vùng giao và phí giao.",
  },
  {
    href: "/admin/settings/site",
    title: "Trang chủ & giới thiệu",
    Icon: IconNews,
    description: "Tiêu đề và ảnh lớn trang chủ, trang Giới thiệu, ảnh đầu các trang, mạng xã hội, mô tả khi chia sẻ link.",
  },
  {
    href: "/admin/settings/branch",
    title: "Thông tin quán & giờ mở cửa",
    Icon: IconHome,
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
              className="group flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-xs transition-colors hover:border-red-300"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                <section.Icon width={22} height={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-stone-900">{section.title}</span>
                <span className="block text-sm text-stone-600">{section.description}</span>
              </span>
              <IconArrowRight className="shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-red-700" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
