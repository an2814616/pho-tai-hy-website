import type { Metadata } from "next";
import Link from "next/link";
import { menuPath, ui } from "@/lib/i18n";

export const metadata: Metadata = {
  alternates: { languages: { vi: "/", en: "/en" } },
};

/** Trang chủ tiếng Anh – bản tạm, làm đầy đủ ở bước "Trang chủ". */
export default function EnglishHomePage() {
  const t = ui.en;
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
      <h1 className="mb-3 text-4xl font-bold tracking-tight text-stone-900">{t.siteName}</h1>
      <p className="mb-8 text-lg text-stone-600">{t.tagline}</p>
      <Link
        href={menuPath("en")}
        className="rounded-lg bg-red-700 px-6 py-3 font-medium text-white shadow hover:bg-red-800"
      >
        {t.viewMenu}
      </Link>
    </section>
  );
}
