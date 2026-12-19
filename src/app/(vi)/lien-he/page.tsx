import type { Metadata } from "next";
import { formatPhone } from "@/lib/branch-links";
import { Suspense } from "react";
import { ContactView } from "@/components/public/ContactView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { BreadcrumbStructuredData, RestaurantStructuredData } from "@/components/public/StructuredData";
import { getMainBranch } from "@/server/dal/branch";
import { shopAddress } from "@/server/seo/menu-metadata";
import { contactPath, langAlternates, ui } from "@/lib/i18n";
import { PageBody, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata(): Promise<Metadata> {
  const [branch, address] = await Promise.all([getMainBranch(), shopAddress()]);
  return {
    title: "Liên hệ & hỏi đáp – đặt chỗ, địa chỉ, giờ mở cửa",
    description:
      branch && address
        ? `Phở Tài Hy: ${address}. Gọi / Zalo ${formatPhone(branch.phone)}. Giữ chỗ nhóm đông, chỗ đậu ô tô, hoá đơn, giờ mở cửa và đánh giá trên Google.`
        : "Địa chỉ, số điện thoại, Zalo và giờ mở cửa của Phở Tài Hy.",
    alternates: langAlternates("vi", "/lien-he", "/en/contact"),
  };
}

export default function ContactPage() {
  return (
    <>
      <PhotoPageHeader page="contact" eyebrow={ui.vi.siteName} title={ui.vi.contact} intro={ui.vi.contactIntro} />
      <TableSurface>
        <PageBody>
          <BreadcrumbStructuredData lang="vi" name={ui.vi.contact} path={contactPath("vi")} />
          <ContactView lang="vi" />
          <Suspense fallback={null}>
            <RestaurantStructuredData lang="vi" />
          </Suspense>
        </PageBody>
      </TableSurface>
    </>
  );
}
