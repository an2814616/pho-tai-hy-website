import type { Metadata } from "next";
import { PublicShell, publicViewport } from "@/components/public/PublicShell";
import { ENGLISH_ENABLED } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site-url";
import "../globals.css";

export const viewport = publicViewport;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { type: "website", siteName: "Phở Tài Hy", locale: "en_US", alternateLocale: "vi_VN" },
  title: {
    default: "Phở Tài Hy - Traditional Vietnamese Pho",
    template: "%s | Phở Tài Hy",
  },
  description:
    "Official website of Phở Tài Hy restaurant. Traditional family-recipe pho made with fresh ingredients.",
  // Bản EN đang tạm ẩn cho tới khi dịch xong – không cho Google lập chỉ mục (xem ENGLISH_ENABLED).
  ...(!ENGLISH_ENABLED && { robots: { index: false, follow: true } }),
};

/** `modal`: chi tiết món dạng bảng trượt khi bấm món từ trong site (xem `@modal`, MenuItemSheet). */
export default function EnglishLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <PublicShell lang="en" modal={modal}>
      {children}
    </PublicShell>
  );
}
