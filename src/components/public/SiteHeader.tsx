import Link from "next/link";
import { Suspense } from "react";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { ENGLISH_ENABLED, homePath, mainNavItems, ui, type Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { HeaderCta, HeaderCtaFallback } from "./HeaderCta";
import { LanguageSwitcher, LanguageSwitcherFallback } from "./LanguageSwitcher";
import { BrandMark } from "./BrandMark";
import { ChatIcon, PhoneIcon, PinIcon } from "./icons";
import { MobileNav } from "./MobileNav";
import { OpenStatusLine } from "./OpenStatusLine";
import { HeaderCartLink } from "./cart/CartLinks";
import { getOrderingSettings } from "@/server/dal/site";

/**
 * Header: logo · điều hướng · VI|EN · nút Thực đơn (desktop). Nền nâu mực + viền đồng thau để biển đỏ nổi bật.
 * Điện thoại: không dính – cuộn đi như một phần trang (header tự ẩn làm khách lớn tuổi lạc ☰);
 * điều hướng thường ngày do thanh dưới đáy gánh. Từ md: dính trên cùng.
 * Trang có ảnh lớn (trang chủ): thanh trong suốt phủ lên ảnh; máy tính cuộn xuống thì đặc dần + thu gọn
 * (CSS theo vị trí cuộn, xem `.site-header` trong globals.css – không JS).
 */
export function SiteHeader({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const navItems = mainNavItems(lang);
  // Logo đã dẫn về trang chủ → desktop không cần mục "Trang chủ".
  const desktopItems = navItems.filter((item) => item.href !== homePath[lang]);

  return (
    <header className="site-header relative z-30 h-16 border-b border-brass/60 bg-ink text-paper md:sticky md:top-0">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        {/* Biển hiệu đỏ "Phở Tài Hy" (giống chân trang, tờ Thực đơn). Bấm về trang chủ. */}
        <Link
          href={homePath[lang]}
          className="shrink-0 rounded-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-light active:opacity-80"
        >
          <BrandMark name={t.siteName} size="sm" />
        </Link>
        <div className="flex items-center gap-1 sm:gap-2 md:gap-6">
          <nav aria-label={t.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-7">
              {desktopItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[0.95rem] text-paper/80 underline-offset-[6px] transition-colors hover:text-paper hover:underline"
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
          <MobileNav
            items={navItems}
            labels={{ open: t.openNav, close: t.closeNav, nav: t.mainNav, siteName: t.siteName, tagline: t.tagline }}
          >
            <Suspense fallback={null}>
              <DrawerContact lang={lang} />
            </Suspense>
          </MobileNav>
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

/** Cuối ngăn ☰ (điện thoại): đang mở / đóng cửa, địa chỉ, Gọi · Zalo · Chỉ đường. */
async function DrawerContact({ lang }: { lang: Lang }) {
  const branch = await getMainBranch();
  if (!branch) return null;
  const t = ui[lang];
  const tile = "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg text-sm font-semibold transition-colors";
  const outline = `${tile} bg-paper/5 text-paper ring-1 ring-paper/15 active:bg-paper/15`;
  return (
    <>
      <OpenStatusLine
        hours={{ weekly: branch.openingHours, special: branch.specialHours }}
        labels={{ open: t.openNow, closed: t.closedNow }}
      />
      <p className="mt-1.5 text-sm leading-relaxed text-paper/70">{branch.address}</p>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <a href={`tel:${phoneDigits(branch.phone)}`} className={`${tile} bg-brand text-paper active:bg-brand-dark`}>
          <PhoneIcon />
          {t.call}
        </a>
        <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={outline}>
          <ChatIcon className="text-brass-light" />
          {t.zalo}
        </a>
        <a href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" className={outline}>
          <PinIcon className="text-brass-light" />
          {t.directions}
        </a>
      </div>
    </>
  );
}

/** Nút giỏ (mọi cỡ màn hình) – chỉ khi đang nhận đơn online (ADR 0002). */
async function HeaderCart({ lang }: { lang: Lang }) {
  const { orderingEnabled } = await getOrderingSettings();
  return orderingEnabled ? <HeaderCartLink lang={lang} /> : null;
}
