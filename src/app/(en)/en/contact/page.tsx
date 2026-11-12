import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView, ContactViewFallback } from "@/components/public/ContactView";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Contact",
  description: "Address, phone, Zalo and opening hours of Phở Tài Hy.",
  alternates: { languages: { vi: "/lien-he", en: "/en/contact" } },
};

export default function EnglishContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-stone-900">{ui.en.contact}</h1>
      <p className="mb-8 text-stone-600">{ui.en.contactIntro}</p>
      <Suspense fallback={<ContactViewFallback />}>
        <ContactView lang="en" />
      </Suspense>
    </div>
  );
}
