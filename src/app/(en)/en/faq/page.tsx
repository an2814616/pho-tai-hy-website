import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqView, FaqViewFallback, faqAlternates } from "@/components/public/FaqView";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";

const t = ui.en;

export const metadata: Metadata = {
  title: t.faqTitle,
  description: "Common questions about Phở Tài Hy's opening hours, location, bookings and menu.",
  alternates: faqAlternates(),
};

export default function EnglishFaqPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={t.faq} title={t.faqTitle} intro={t.faqIntro} />
      <Suspense fallback={<FaqViewFallback />}>
        <FaqView lang="en" />
      </Suspense>
    </div>
  );
}
