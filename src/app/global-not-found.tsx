import type { Metadata } from "next";
import { homePath, ui } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 – Không tìm thấy trang | Page not found",
  robots: { index: false },
};

/** 404 chung cho mọi URL không khớp route (app có nhiều root layout). */
export default function GlobalNotFound() {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="flex min-h-full items-center justify-center p-6">
        <main className="max-w-md text-center">
          <p className="mb-2 text-5xl font-bold text-red-700">404</p>
          <h1 className="mb-1 text-xl font-semibold text-stone-900">{ui.vi.notFoundTitle}</h1>
          <p lang="en" className="mb-6 text-stone-500">{ui.en.notFoundTitle}</p>
          <div className="flex justify-center gap-3">
            <a href={homePath.vi} className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 font-medium text-white">
              {ui.vi.notFoundBack}
            </a>
            <a href={homePath.en} lang="en" className="inline-flex min-h-11 items-center rounded-lg bg-stone-100 px-4 font-medium text-stone-800">
              {ui.en.notFoundBack}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
