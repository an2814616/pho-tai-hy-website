import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView } from "@/components/public/ContactView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { langAlternates, ui } from "@/lib/i18n";
import { PageBody, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Contact & FAQ",
  description: "Reserve for a group, parking, invoices, opening hours, directions and common questions about Phở Tài Hy.",
  alternates: langAlternates("en", "/lien-he", "/en/contact"),
};

export default function EnglishContactPage() {
  return (
    <>
      <PhotoPageHeader page="contact" eyebrow={ui.en.siteName} title={ui.en.contact} intro={ui.en.contactIntro} />
      <TableSurface>
        <PageBody>
          <ContactView lang="en" />
          <Suspense fallback={null}>
            <RestaurantStructuredData lang="en" />
          </Suspense>
        </PageBody>
      </TableSurface>
    </>
  );
}
