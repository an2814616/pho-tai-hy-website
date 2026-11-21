import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView, ContactViewFallback } from "@/components/public/ContactView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { langAlternates, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Địa chỉ, số điện thoại, Zalo và giờ mở cửa của Phở Tài Hy.",
  alternates: langAlternates("/lien-he", "/en/contact"),
};

export default function ContactPage() {
  return (
    <>
      <PhotoPageHeader page="contact" eyebrow={ui.vi.siteName} title={ui.vi.contact} intro={ui.vi.contactIntro} />
      <TableSurface>
        <PaperSheet>
          <Suspense fallback={<ContactViewFallback />}>
            <ContactView lang="vi" />
          </Suspense>
          <Suspense fallback={null}>
            <RestaurantStructuredData lang="vi" />
          </Suspense>
        </PaperSheet>
      </TableSurface>
    </>
  );
}
