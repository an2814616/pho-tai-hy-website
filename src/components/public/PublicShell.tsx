import type { Viewport } from "next";
import Script from "next/script";
import { Suspense, type ReactNode } from "react";
import { fontVariables } from "@/app/fonts";
import { UMAMI_SCRIPT_URL, UMAMI_WEBSITE_ID } from "@/lib/analytics";
import { ui, type Lang } from "@/lib/i18n";
import { AnalyticsClicks } from "./AnalyticsClicks";
import { MobileActionBar, MobileActionBarFallback } from "./MobileActionBar";
import { SiteFooter, SiteFooterFallback } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TapRipple } from "./TapRipple";

/**
 * Viewport chung cho root layout vi và en.
 * `colorScheme: "only light"` + `color-scheme` trong globals.css: chặn chế độ tự đảo màu tối của Samsung Internet /
 * Chrome Android (giấy kem bị đổi thành xám đen). `viewportFit: "cover"` để `env(safe-area-inset-*)` có giá trị trên iPhone.
 */
export const publicViewport: Viewport = {
  themeColor: "#1d1916", // trùng nền thanh đầu trang
  colorScheme: "only light",
  viewportFit: "cover",
};

/** Phần thân dùng chung cho root layout vi và en. */
export function PublicShell({ lang, children, modal }: { lang: Lang; children: ReactNode; modal?: ReactNode }) {
  return (
    <html lang={lang} className={`${fontVariables} h-full antialiased`}>
      <body className="paper-grain flex [-webkit-tap-highlight-color:transparent] min-h-full flex-col bg-paper text-ink pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {/* Người dùng bàn phím: Tab đầu tiên → nhảy qua header vào thẳng nội dung. */}
        <a
          href="#noi-dung"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
        >
          {ui[lang].skipToContent}
        </a>
        <SiteHeader lang={lang} />
        <main id="noi-dung" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Suspense fallback={<SiteFooterFallback />}>
          <SiteFooter lang={lang} />
        </Suspense>
        <Suspense fallback={<MobileActionBarFallback />}>
          <MobileActionBar lang={lang} />
        </Suspense>
        {modal}
        <TapRipple />
        {UMAMI_WEBSITE_ID && (
          <>
            {/* Đo lượt truy cập (Umami Cloud, không cookie) – chỉ khi đặt NEXT_PUBLIC_UMAMI_WEBSITE_ID, xem lib/analytics. */}
            <Script src={UMAMI_SCRIPT_URL} data-website-id={UMAMI_WEBSITE_ID} strategy="afterInteractive" />
            <AnalyticsClicks />
          </>
        )}
      </body>
    </html>
  );
}
