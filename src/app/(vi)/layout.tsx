import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Phở Tài Hy - Đậm Đà Phong Vị Truyền Thống",
    template: "%s | Phở Tài Hy",
  },
  description:
    "Trang chủ chính thức của nhà hàng Phở Tài Hy. Hương vị phở gia truyền, nguyên liệu tươi ngon chọn lọc.",
};

export default function VietnameseLayout({ children }: LayoutProps<"/">) {
  return <PublicShell lang="vi">{children}</PublicShell>;
}
