import { Suspense, type ReactNode } from "react";
import { fontVariables } from "@/app/fonts";
import type { Lang } from "@/lib/i18n";
import { MobileActionBar, MobileActionBarFallback } from "./MobileActionBar";
import { SiteFooter, SiteFooterFallback } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Phần thân dùng chung cho root layout vi và en. */
export function PublicShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} className={`${fontVariables} h-full antialiased`}>
      <body className="paper-grain flex min-h-full flex-col bg-paper text-ink pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteHeader lang={lang} />
        <main className="flex-1">{children}</main>
        <Suspense fallback={<SiteFooterFallback />}>
          <SiteFooter lang={lang} />
        </Suspense>
        <Suspense fallback={<MobileActionBarFallback />}>
          <MobileActionBar lang={lang} />
        </Suspense>
      </body>
    </html>
  );
}
