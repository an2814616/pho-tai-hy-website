import Link from "next/link";
import { homePath, menuPath, ui, type Lang } from "@/lib/i18n";
import { BowlMotif } from "./icons";

/** Nội dung 404 bên trong layout công khai (khi trang gọi `notFound()`). Nút xếp dọc, rộng hết trên điện thoại. */
export function NotFoundContent({ lang }: { lang: Lang }) {
  const t = ui[lang];
  return (
    <section className="mx-4 my-6 flex max-w-md flex-col items-center rounded-lg bg-card px-6 py-10 text-center shadow-card ring-1 ring-paper/10 sm:mx-auto sm:my-10 sm:py-14">
      <BowlMotif className="steam-rise w-24 text-brass-light/70" />
      <p className="mt-4 font-display text-6xl font-medium text-brass-light">404</p>
      <h1 className="mt-2 font-display text-2xl font-medium text-paper">{t.notFoundTitle}</h1>
      <div className="mt-8 grid w-full gap-3 sm:w-auto sm:grid-flow-col">
        <Link
          href={menuPath(lang)}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
        >
          {t.viewMenu}
        </Link>
        <Link
          href={homePath[lang]}
          className="inline-flex min-h-12 items-center justify-center rounded-sm bg-card px-5 font-medium text-brass-light shadow-card ring-1 ring-brass-light transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-[0.97]"
        >
          {t.notFoundBack}
        </Link>
      </div>
    </section>
  );
}
