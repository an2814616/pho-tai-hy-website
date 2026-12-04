import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/public/PageHeader";
import { PRIVACY_UPDATED, PrivacyContact, PrivacySections, privacyAlternates } from "@/components/public/PrivacyView";
import { formatShopDay } from "@/lib/hours";
import { ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

const t = ui.vi;

export const metadata: Metadata = {
  title: t.privacy,
  description: "Website Phở Tài Hy không thu thập thông tin cá nhân của khách, không dùng cookie theo dõi.",
  alternates: privacyAlternates("vi"),
};

export default function PrivacyPage() {
  return (
    <TableSurface>
      <PageHeader
        eyebrow={t.siteName}
        title={t.privacy}
        intro={`${t.lastUpdated}: ${formatShopDay(new Date(`${PRIVACY_UPDATED}T00:00:00Z`), "vi")}`}
      />
      <PaperSheet>
        <article className="max-w-3xl">
          <PrivacySections lang="vi" />
          <Suspense fallback={null}>
            <PrivacyContact lang="vi" />
          </Suspense>
        </article>
      </PaperSheet>
    </TableSurface>
  );
}
