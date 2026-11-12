import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqView, FaqViewFallback, faqAlternates } from "@/components/public/FaqView";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";

const t = ui.vi;

export const metadata: Metadata = {
  title: t.faqTitle,
  description: "Câu hỏi thường gặp về giờ mở cửa, địa chỉ, đặt bàn và thực đơn của Phở Tài Hy.",
  alternates: faqAlternates(),
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={t.faq} title={t.faqTitle} intro={t.faqIntro} />
      <Suspense fallback={<FaqViewFallback />}>
        <FaqView lang="vi" />
      </Suspense>
    </div>
  );
}
