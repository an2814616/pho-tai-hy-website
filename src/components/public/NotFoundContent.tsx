import Link from "next/link";
import { homePath, menuPath, ui, type Lang } from "@/lib/i18n";
import { BowlMotif } from "./icons";

/** Nội dung 404 bên trong layout công khai (khi trang gọi `notFound()`). Nút xếp dọc, rộng hết trên điện thoại. */
export function NotFoundContent({ lang }: { lang: Lang }) {
  const t = ui[lang];
  return (
    <section className="mx-auto flex max-w-sm flex-col items-center px-4 py-12 text-center sm:py-16">
      <BowlMotif className="w-24 text-brass" />
      <p className="mt-4 font-display text-6xl font-medium text-brand">404</p>
      <h1 className="mt-2 font-display text-2xl font-medium text-ink">{t.notFoundTitle}</h1>
      <div className="mt-8 grid w-full gap-3 sm:w-auto sm:grid-flow-col">
        <Link
          href={menuPath(lang)}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper hover:bg-brand-dark"
        >
          {t.viewMenu}
        </Link>
        <Link
          href={homePath[lang]}
          className="inline-flex min-h-12 items-center justify-center rounded-sm border border-brand px-5 font-medium text-brand hover:bg-brand hover:text-paper"
        >
          {t.notFoundBack}
        </Link>
      </div>
    </section>
  );
}
