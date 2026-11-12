import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactView, ContactViewFallback } from "@/components/public/ContactView";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Địa chỉ, số điện thoại, Zalo và giờ mở cửa của Phở Tài Hy.",
  alternates: { languages: { vi: "/lien-he", en: "/en/contact" } },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-stone-900">{ui.vi.contact}</h1>
      <p className="mb-8 text-stone-600">{ui.vi.contactIntro}</p>
      <Suspense fallback={<ContactViewFallback />}>
        <ContactView lang="vi" />
      </Suspense>
    </div>
  );
}
