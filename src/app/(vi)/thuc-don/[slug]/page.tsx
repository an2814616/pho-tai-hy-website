import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BackToMenuLink,
  MenuItemDetail,
  MenuItemDetailFallback,
  menuItemMetadata,
} from "@/components/public/MenuItemDetail";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";
import { getPublicMenu } from "@/server/dal/menu";

/**
 * Dựng sẵn trang từng món lúc build → nội dung nằm ngay trong HTML (không chờ JS). Món thêm sau vẫn mở được bình thường.
 * Cache Components đòi ít nhất một giá trị: thực đơn rỗng → một slug không tồn tại (trang "không tìm thấy").
 */
export async function generateStaticParams() {
  const slugs = (await getPublicMenu()).flatMap((category) => category.items.map(({ slug }) => ({ slug })));
  return slugs.length > 0 ? slugs : [{ slug: "chua-co-mon" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/thuc-don/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "vi");
}

export default function MenuItemPage({ params }: PageProps<"/thuc-don/[slug]">) {
  return (
    // Cùng bố cục "tờ giấy trên mặt bàn" như trang Thực đơn: nút quay lại trên mặt bàn, món nằm trên tờ giấy.
    <TableSurface>
      <div className="pt-5 md:pt-10">
        <BackToMenuLink lang="vi" />
        <PaperSheet>
          <Suspense fallback={<MenuItemDetailFallback lang="vi" />}>
            <MenuItemDetail params={params} lang="vi" />
          </Suspense>
        </PaperSheet>
      </div>
    </TableSurface>
  );
}
