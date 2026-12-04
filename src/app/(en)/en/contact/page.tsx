import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView } from "@/components/public/ContactView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { langAlternates, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Address, phone, Zalo and opening hours of Phở Tài Hy.",
  alternates: langAlternates("en", "/lien-he", "/en/contact"),
};

export default function EnglishContactPage() {
  return (
    <>
      <PhotoPageHeader page="contact" eyebrow={ui.en.siteName} title={ui.en.contact} intro={ui.en.contactIntro} />
      <TableSurface>
        <PaperSheet>
          <ContactView lang="en" />
          <Suspense fallback={null}>
            <RestaurantStructuredData lang="en" />
          </Suspense>
        </PaperSheet>
      </TableSurface>
    </>
  );
}
