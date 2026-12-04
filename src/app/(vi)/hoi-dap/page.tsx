import type { Metadata } from "next";
import { FaqView, faqAlternates } from "@/components/public/FaqView";
import { PageHeader } from "@/components/public/PageHeader";
import { BreadcrumbStructuredData } from "@/components/public/StructuredData";
import { faqPath, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

const t = ui.vi;

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp – giờ mở cửa, địa chỉ, giá phở",
  description: "Câu hỏi thường gặp về giờ mở cửa, địa chỉ, đặt bàn và thực đơn của Phở Tài Hy.",
  alternates: faqAlternates("vi"),
};

export default function FaqPage() {
  return (
    <TableSurface>
      <PageHeader eyebrow={t.faq} title={t.faqTitle} intro={t.faqIntro} />
      <PaperSheet>
        <BreadcrumbStructuredData lang="vi" name={t.faqTitle} path={faqPath("vi")} />
        <FaqView lang="vi" />
      </PaperSheet>
    </TableSurface>
  );
}
