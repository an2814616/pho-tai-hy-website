"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { menuPath, ui, type Lang } from "@/lib/i18n";
import { ChatIcon, PhoneIcon } from "./icons";
import { useShopOpen, type ShopHours } from "./useShopOpen";

const buttonClass =
  "hidden items-center gap-2 rounded-sm bg-brand px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-brand-dark md:inline-flex";

/**
 * Nút đỏ bên phải header (chỉ máy tính). Thường là "Xem thực đơn"; khi khách đã ở Thực đơn / trang một món,
 * nút đó thừa (bấm vào tưởng sang trang khác) → đổi thành "Gọi đặt món" (`tel:`);
 * ngoài giờ mở cửa không ai nghe máy → "Nhắn Zalo đặt trước" (quán đọc tin khi mở cửa).
 * `usePathname()` cần request → SiteHeader bọc trong `<Suspense>` với `HeaderCtaFallback`.
 */
export function HeaderCta({
  lang,
  phone,
  zaloHref,
  hours,
}: {
  lang: Lang;
  phone: string;
  zaloHref: string;
  hours: ShopHours;
}) {
  const pathname = usePathname() ?? "";
  const open = useShopOpen(hours);
  const menu = menuPath(lang);
  const onMenu = pathname === menu || pathname.startsWith(`${menu}/`);

  if (onMenu && !open) {
    return (
      <a href={zaloHref} target="_blank" rel="noopener noreferrer" className={buttonClass}>
        <ChatIcon width={16} height={16} />
        {ui[lang].zaloPreOrder}
      </a>
    );
  }
  if (onMenu) {
    return (
      <a href={`tel:${phone}`} className={buttonClass}>
        <PhoneIcon width={16} height={16} />
        {ui[lang].callToOrder}
      </a>
    );
  }
  return <HeaderCtaFallback lang={lang} />;
}

/** Bản tạm trước khi biết đường dẫn (và khi chưa có số điện thoại): "Xem thực đơn". */
export function HeaderCtaFallback({ lang }: { lang: Lang }) {
  return (
    <Link href={menuPath(lang)} className={buttonClass}>
      {ui[lang].viewMenu}
    </Link>
  );
}
