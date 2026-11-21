import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BackToMenuLink,
  MenuItemDetail,
  MenuItemDetailFallback,
  menuItemMetadata,
} from "@/components/public/MenuItemDetail";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata({
  params,
}: PageProps<"/en/menu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "en");
}

export default function EnglishMenuItemPage({ params }: PageProps<"/en/menu/[slug]">) {
  return (
    // Cùng bố cục "tờ giấy trên mặt bàn" như trang Thực đơn: nút quay lại trên mặt bàn, món nằm trên tờ giấy.
    <TableSurface>
      <div className="pt-5 md:pt-10">
        <BackToMenuLink lang="en" />
        <PaperSheet>
          <Suspense fallback={<MenuItemDetailFallback lang="en" />}>
            <MenuItemDetail params={params} lang="en" />
          </Suspense>
        </PaperSheet>
      </div>
    </TableSurface>
  );
}
