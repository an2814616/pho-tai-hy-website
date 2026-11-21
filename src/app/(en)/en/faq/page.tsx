import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqView, FaqViewFallback, faqAlternates } from "@/components/public/FaqView";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

const t = ui.en;

export const metadata: Metadata = {
  title: t.faqTitle,
  description: "Common questions about Phở Tài Hy's opening hours, location, bookings and menu.",
  alternates: faqAlternates(),
};

export default function EnglishFaqPage() {
  return (
    <TableSurface>
      <PageHeader eyebrow={t.faq} title={t.faqTitle} intro={t.faqIntro} />
      <PaperSheet>
        <Suspense fallback={<FaqViewFallback />}>
          <FaqView lang="en" />
        </Suspense>
      </PaperSheet>
    </TableSurface>
  );
}
