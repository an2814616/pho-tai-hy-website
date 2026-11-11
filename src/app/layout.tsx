import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Phở Tài Hy - Đậm Đà Phong Vị Truyền Thống",
  description: "Trang chủ chính thức của nhà hàng Phở Tài Hy. Hương vị phở gia truyền, nguyên liệu tươi ngon chọn lọc.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}

