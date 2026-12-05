import Link from "next/link";
import { Suspense } from "react";
import { phoneDigits, zaloUrl } from "@/lib/branch-links";
import { ENGLISH_ENABLED, homePath, mainNavItems, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { HeaderCta, HeaderCtaFallback } from "./HeaderCta";
import { LanguageSwitcher, LanguageSwitcherFallback } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { HeaderCartLink } from "./cart/CartLinks";
import { getOrderingSettings } from "@/server/dal/site";

/**
 * Header: logo · điều hướng · VI|EN · nút Thực đơn (desktop).
 * Điện thoại: không dính – cuộn đi như một phần trang (header tự ẩn làm khách lớn tuổi lạc ☰);
 * điều hướng thường ngày do thanh dưới đáy gánh. Từ md: dính trên cùng.
 */
export function SiteHeader({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const navItems = mainNavItems(lang);
  // Logo đã dẫn về trang chủ → desktop không cần mục "Trang chủ".
  const desktopItems = navItems.filter((item) => item.href !== homePath[lang]);

  return (
    <header className="relative z-30 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85 md:sticky md:top-0">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        {/* Chỉ logo (đã có chữ PHỞ TÀI HY) – không lặp tên quán bên cạnh. Bấm về trang chủ. */}
        <Link
          href={homePath[lang]}
          className="shrink-0 rounded-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:opacity-80"
          aria-label={t.siteName}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="" width={512} height={512} className="size-14 rounded-sm" />
        </Link>
        <div className="flex items-center gap-1 sm:gap-2 md:gap-6">
          <nav aria-label={t.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-7">
              {desktopItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[0.95rem] text-ink-soft underline-offset-[6px] transition-colors hover:text-ink hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* Bản EN đang tạm ẩn: chỉ hiện nút VI/EN khi khách đang ở trang /en (để về được tiếng Việt). */}
          {(ENGLISH_ENABLED || lang === "en") && (
            <Suspense fallback={<LanguageSwitcherFallback lang={lang} />}>
              <LanguageSwitcher lang={lang} />
            </Suspense>
          )}
          <Suspense fallback={null}>
            <HeaderCart lang={lang} />
          </Suspense>
          <Suspense fallback={<HeaderCtaFallback lang={lang} />}>
            <HeaderCallToAction lang={lang} />
          </Suspense>
          <MobileNav items={navItems} labels={{ open: t.openNav, close: t.closeNav, nav: t.mainNav }} />
        </div>
      </div>
    </header>
  );
}

/** Nút đỏ header (máy tính): "Xem thực đơn", hoặc ở Thực đơn "Gọi đặt món" / "Nhắn Zalo đặt trước" (ngoài giờ). */
async function HeaderCallToAction({ lang }: { lang: Lang }) {
  const branch = await getMainBranch();
  if (!branch) return <HeaderCtaFallback lang={lang} />;
  return (
    <HeaderCta
      lang={lang}
      phone={phoneDigits(branch.phone)}
      zaloHref={zaloUrl(branch.zaloPhone ?? branch.phone)}
      hours={{ weekly: branch.openingHours, special: branch.specialHours }}
    />
  );
}

/** Nút giỏ (mọi cỡ màn hình) – chỉ khi đang nhận đơn online (ADR 0002). */
async function HeaderCart({ lang }: { lang: Lang }) {
  const { orderingEnabled } = await getOrderingSettings();
  return orderingEnabled ? <HeaderCartLink lang={lang} /> : null;
}
