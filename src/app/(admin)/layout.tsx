import type { Metadata } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Quản trị | Phở Tài Hy", template: "%s | Quản trị Phở Tài Hy" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${fontVariables} h-full antialiased`}>
      <body className="cms min-h-full bg-stone-50">{children}</body>
    </html>
  );
}
