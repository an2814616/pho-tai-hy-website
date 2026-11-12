import Link from "next/link";
import { homePath, menuPath, ui, type Lang } from "@/lib/i18n";

/** Nội dung 404 bên trong layout công khai (khi trang gọi `notFound()`). */
export function NotFoundContent({ lang }: { lang: Lang }) {
  const t = ui[lang];
  return (
    <section className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <p className="mb-2 text-5xl font-bold text-red-700">404</p>
      <h1 className="mb-6 text-xl font-semibold text-stone-900">{t.notFoundTitle}</h1>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={menuPath(lang)} className="rounded-lg bg-red-700 px-4 py-2 font-medium text-white">
          {t.menu}
        </Link>
        <Link
          href={homePath[lang]}
          className="rounded-lg bg-stone-100 px-4 py-2 font-medium text-stone-800"
        >
          {t.notFoundBack}
        </Link>
      </div>
    </section>
  );
}
