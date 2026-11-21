import { Suspense } from "react";
import { ui, type Lang } from "@/lib/i18n";
import { MenuItemDetail, MenuItemDetailFallback } from "./MenuItemDetail";
import { MenuItemSheet } from "./MenuItemSheet";

/**
 * Nội dung khe `@modal` khi bấm một món từ trong site: bảng trượt bọc chi tiết món.
 * `params` là dữ liệu lúc request → bọc trong `<Suspense>` (cacheComponents).
 */
export function MenuItemSheetRoute({ params, lang }: { params: Promise<{ slug: string }>; lang: Lang }) {
  return (
    <Suspense fallback={null}>
      <SheetForSlug params={params} lang={lang} />
    </Suspense>
  );
}

async function SheetForSlug({ params, lang }: { params: Promise<{ slug: string }>; lang: Lang }) {
  const { slug } = await params;
  return (
    <MenuItemSheet slug={slug} closeLabel={ui[lang].closeSheet}>
      <Suspense fallback={<MenuItemDetailFallback lang={lang} />}>
        <MenuItemDetail params={params} lang={lang} variant="sheet" />
      </Suspense>
    </MenuItemSheet>
  );
}
