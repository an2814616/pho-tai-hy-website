"use client";

import { usePathname } from "next/navigation";
import { counterpartPath, homePath, ui, type Lang } from "@/lib/i18n";

/**
 * Nút VI | EN trỏ tới trang tương ứng. `usePathname()` chỉ có lúc request trên route động,
 * nên SiteHeader bọc component này trong `<Suspense fallback={<LanguageSwitcherFallback />}>`.
 */
export function LanguageSwitcher({ lang }: { lang: Lang }) {
  return <LanguageLinks lang={lang} pathname={usePathname() ?? homePath[lang]} />;
}

/** Bản tạm trước khi biết đường dẫn: nút ngôn ngữ kia trỏ về trang chủ của nó. */
export function LanguageSwitcherFallback({ lang }: { lang: Lang }) {
  return <LanguageLinks lang={lang} pathname={homePath[lang]} />;
}

function LanguageLinks({ lang, pathname }: { lang: Lang; pathname: string }) {
  return (
    <nav aria-label={ui[lang].switchLanguage} className="flex items-center text-xs font-semibold tracking-wider">
      {(["vi", "en"] as const).map((target, index) => {
        const isCurrent = target === lang;
        return (
          <span key={target} className="flex items-center">
            {index > 0 && <span className="text-paper/30" aria-hidden="true">/</span>}
            {isCurrent ? (
              <span aria-current="true" className="flex min-h-11 min-w-11 items-center justify-center px-1.5 text-paper">
                {target.toUpperCase()}
              </span>
            ) : (
              // Đổi root layout (lang khác) → tải lại trang đầy đủ, dùng <a> thường.
              <a
                href={counterpartPath(pathname, target)}
                hrefLang={target}
                lang={target}
                className="flex min-h-11 min-w-11 items-center justify-center px-1.5 text-paper/60 hover:text-paper"
              >
                {target.toUpperCase()}
              </a>
            )}
          </span>
        );
      })}
    </nav>
  );
}
