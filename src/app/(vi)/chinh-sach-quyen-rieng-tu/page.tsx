import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/public/PageHeader";
import { PRIVACY_UPDATED, PrivacyContact, PrivacySections, privacyAlternates } from "@/components/public/PrivacyView";
import { formatShopDay } from "@/lib/hours";
import { ui } from "@/lib/i18n";

const t = ui.vi;

export const metadata: Metadata = {
  title: t.privacy,
  description: "Website Phở Tài Hy không thu thập thông tin cá nhân của khách, không dùng cookie theo dõi.",
  alternates: privacyAlternates(),
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader
        eyebrow={t.siteName}
        title={t.privacy}
        intro={`${t.lastUpdated}: ${formatShopDay(new Date(`${PRIVACY_UPDATED}T00:00:00Z`), "vi")}`}
      />
      <article className="max-w-3xl">
        <PrivacySections lang="vi" />
        <Suspense fallback={null}>
          <PrivacyContact lang="vi" />
        </Suspense>
      </article>
    </div>
  );
}
