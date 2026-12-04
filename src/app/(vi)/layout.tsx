import type { Metadata } from "next";
import { PublicShell, publicViewport } from "@/components/public/PublicShell";
import { SITE_URL } from "@/lib/site-url";
import "../globals.css";

export const viewport = publicViewport;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { type: "website", siteName: "Phở Tài Hy", locale: "vi_VN", alternateLocale: "en_US" },
  title: {
    default: "Phở Tài Hy - Đậm Đà Phong Vị Truyền Thống",
    template: "%s | Phở Tài Hy",
  },
  description:
    "Trang chủ chính thức của nhà hàng Phở Tài Hy. Hương vị phở gia truyền, nguyên liệu tươi ngon chọn lọc.",
};

/** `modal`: chi tiết món dạng bảng trượt khi bấm món từ trong site (xem `@modal`, MenuItemSheet). */
export default function VietnameseLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <PublicShell lang="vi" modal={modal}>
      {children}
    </PublicShell>
  );
}
