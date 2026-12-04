import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/public/PageHeader";
import { PRIVACY_UPDATED, PrivacyContact, PrivacySections, privacyAlternates } from "@/components/public/PrivacyView";
import { formatShopDay } from "@/lib/hours";
import { ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

const t = ui.en;

export const metadata: Metadata = {
  title: t.privacy,
  description: "The Phở Tài Hy website collects no personal data from visitors and uses no tracking cookies.",
  alternates: privacyAlternates("en"),
};

export default function EnglishPrivacyPage() {
  return (
    <TableSurface>
      <PageHeader
        eyebrow={t.siteName}
        title={t.privacy}
        intro={`${t.lastUpdated}: ${formatShopDay(new Date(`${PRIVACY_UPDATED}T00:00:00Z`), "en")}`}
      />
      <PaperSheet>
        <article className="max-w-3xl">
          <PrivacySections lang="en" />
          <Suspense fallback={null}>
            <PrivacyContact lang="en" />
          </Suspense>
        </article>
      </PaperSheet>
    </TableSurface>
  );
}
