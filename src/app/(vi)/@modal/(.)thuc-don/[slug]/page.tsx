import type { Metadata } from "next";
import { menuItemMetadata } from "@/components/public/MenuItemDetail";
import { MenuItemSheetRoute } from "@/components/public/MenuItemSheetRoute";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return menuItemMetadata(slug, "vi");
}

/** Bấm món từ trong site → chi tiết mở dạng bảng trượt đè lên trang đang xem (link vẫn là /thuc-don/[slug]). */
export default function MenuItemSheetPage({ params }: Props) {
  return <MenuItemSheetRoute params={params} lang="vi" />;
}
