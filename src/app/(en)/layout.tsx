import type { Metadata } from "next";
import { PublicShell, publicViewport } from "@/components/public/PublicShell";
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
};

export default function EnglishLayout({ children }: LayoutProps<"/">) {
  return <PublicShell lang="en">{children}</PublicShell>;
}
