import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuItemDetail, MenuItemSheetSkeleton, menuItemMetadata } from "@/components/public/MenuItemDetail";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "en");
}

/** Bấm món từ trong site → chi tiết trong bảng trượt (layout bên trên) đè lên trang đang xem; link vẫn là /en/menu/[slug]. */
export default function MenuItemSheetPage({ params }: Props) {
  return (
    <Suspense fallback={<MenuItemSheetSkeleton lang="en" />}>
      <MenuItemDetail params={params} lang="en" variant="sheet" />
    </Suspense>
  );
}
