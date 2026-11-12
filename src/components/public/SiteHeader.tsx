import Link from "next/link";
import { Suspense } from "react";
import { homePath, mainNavItems, ui, type Lang } from "@/lib/i18n";
import { LanguageSwitcher, LanguageSwitcherFallback } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";

export function SiteHeader({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const navItems = mainNavItems(lang);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href={homePath[lang]} className="text-lg font-bold tracking-tight text-red-700">
          {t.siteName}
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label={t.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="rounded px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Suspense fallback={<LanguageSwitcherFallback lang={lang} />}>
            <LanguageSwitcher lang={lang} />
          </Suspense>
          <MobileNav
            items={navItems}
            labels={{ open: t.openNav, close: t.closeNav, nav: t.mainNav }}
          />
        </div>
      </div>
    </header>
  );
}
