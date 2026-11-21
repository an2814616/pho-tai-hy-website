import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqView, FaqViewFallback, faqAlternates } from "@/components/public/FaqView";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

const t = ui.vi;

export const metadata: Metadata = {
  title: t.faqTitle,
  description: "Câu hỏi thường gặp về giờ mở cửa, địa chỉ, đặt bàn và thực đơn của Phở Tài Hy.",
  alternates: faqAlternates(),
};

export default function FaqPage() {
  return (
    <TableSurface>
      <PageHeader eyebrow={t.faq} title={t.faqTitle} intro={t.faqIntro} />
      <PaperSheet>
        <Suspense fallback={<FaqViewFallback />}>
          <FaqView lang="vi" />
        </Suspense>
      </PaperSheet>
    </TableSurface>
  );
}
