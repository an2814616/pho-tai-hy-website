import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Quản trị | Phở Tài Hy", template: "%s | Quản trị Phở Tài Hy" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
