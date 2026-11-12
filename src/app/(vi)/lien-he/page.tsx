import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView, ContactViewFallback } from "@/components/public/ContactView";
import { PageHeader } from "@/components/public/PageHeader";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Địa chỉ, số điện thoại, Zalo và giờ mở cửa của Phở Tài Hy.",
  alternates: { languages: { vi: "/lien-he", en: "/en/contact" } },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.vi.siteName} title={ui.vi.contact} intro={ui.vi.contactIntro} />
      <Suspense fallback={<ContactViewFallback />}>
        <ContactView lang="vi" />
      </Suspense>
      <Suspense fallback={null}>
        <RestaurantStructuredData lang="vi" />
      </Suspense>
    </div>
  );
}
