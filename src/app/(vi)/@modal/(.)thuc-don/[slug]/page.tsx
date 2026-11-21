import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuItemDetail, MenuItemSheetSkeleton, menuItemMetadata } from "@/components/public/MenuItemDetail";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "vi");
}

/** Bấm món từ trong site → chi tiết trong bảng trượt (layout bên trên) đè lên trang đang xem; link vẫn là /thuc-don/[slug]. */
export default function MenuItemSheetPage({ params }: Props) {
  return (
    <Suspense fallback={<MenuItemSheetSkeleton lang="vi" />}>
      <MenuItemDetail params={params} lang="vi" variant="sheet" />
    </Suspense>
  );
}
