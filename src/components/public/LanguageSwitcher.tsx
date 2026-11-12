"use client";

import { usePathname } from "next/navigation";
import { counterpartPath, ui, type Lang } from "@/lib/i18n";

export function LanguageSwitcher({ lang }: { lang: Lang }) {
  const pathname = usePathname() ?? "/";

  return (
    <nav aria-label={ui[lang].switchLanguage} className="flex items-center text-sm font-semibold">
      {(["vi", "en"] as const).map((target, index) => {
        const isCurrent = target === lang;
        return (
          <span key={target} className="flex items-center">
            {index > 0 && <span className="px-1 text-stone-300" aria-hidden="true">|</span>}
            {isCurrent ? (
              <span aria-current="true" className="rounded px-2 py-2 text-red-700">
                {target.toUpperCase()}
              </span>
            ) : (
              // Đổi root layout (lang khác) → tải lại trang đầy đủ, dùng <a> thường.
              <a
                href={counterpartPath(pathname, target)}
                hrefLang={target}
                lang={target}
                className="rounded px-2 py-2 text-stone-500 hover:text-stone-900"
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
