import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView, ContactViewFallback } from "@/components/public/ContactView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Contact",
  description: "Address, phone, Zalo and opening hours of Phở Tài Hy.",
  alternates: { languages: { vi: "/lien-he", en: "/en/contact" } },
};

export default function EnglishContactPage() {
  return (
    <>
      <PhotoPageHeader page="contact" eyebrow={ui.en.siteName} title={ui.en.contact} intro={ui.en.contactIntro} />
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <Suspense fallback={<ContactViewFallback />}>
          <ContactView lang="en" />
        </Suspense>
        <Suspense fallback={null}>
          <RestaurantStructuredData lang="en" />
        </Suspense>
      </div>
    </>
  );
}
