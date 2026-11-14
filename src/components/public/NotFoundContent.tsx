import Link from "next/link";
import { homePath, menuPath, ui, type Lang } from "@/lib/i18n";

/** Nội dung 404 bên trong layout công khai (khi trang gọi `notFound()`). */
export function NotFoundContent({ lang }: { lang: Lang }) {
  const t = ui[lang];
  return (
    <section className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <p className="mb-2 font-display text-6xl font-medium text-brand">404</p>
      <h1 className="mb-6 text-xl font-semibold text-ink">{t.notFoundTitle}</h1>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={menuPath(lang)} className="inline-flex min-h-11 items-center rounded-sm bg-brand px-4 font-medium text-paper hover:bg-brand-dark">
          {t.menu}
        </Link>
        <Link
          href={homePath[lang]}
          className="inline-flex min-h-11 items-center rounded-sm border border-ink/25 px-4 font-medium text-ink hover:border-ink"
        >
          {t.notFoundBack}
        </Link>
      </div>
    </section>
  );
}
