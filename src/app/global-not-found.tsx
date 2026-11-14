import type { Metadata } from "next";
import { BowlMotif } from "@/components/public/icons";
import { homePath, menuPath, ui } from "@/lib/i18n";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 – Không tìm thấy trang | Page not found",
  robots: { index: false },
};

/**
 * 404 chung cho mọi URL không khớp route (app có nhiều root layout → không có header/footer chung).
 * Dùng font + nền giấy + hoạ tiết của quán; song ngữ vì chưa biết khách đang xem tiếng nào.
 */
export default function GlobalNotFound() {
  return (
    <html lang="vi" className={`${fontVariables} h-full antialiased`}>
      <body className="paper-grain flex min-h-full flex-col bg-paper text-ink">
        <header className="border-b border-line">
          <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
            <a href={homePath.vi} className="font-display text-2xl font-medium text-brand">
              Phở Tài Hy
            </a>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="flex w-full max-w-sm flex-col items-center text-center">
            <BowlMotif className="w-28 text-brass" />
            <p className="mt-4 font-display text-6xl font-medium text-brand">404</p>
            <h1 className="mt-2 font-display text-2xl font-medium">{ui.vi.notFoundTitle}</h1>
            <p lang="en" className="mt-1 text-ink-soft">
              {ui.en.notFoundTitle}
            </p>
            <div className="mt-8 grid w-full gap-3">
              <a
                href={homePath.vi}
                className="inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper hover:bg-brand-dark"
              >
                {ui.vi.notFoundBack}
              </a>
              <a
                href={menuPath("vi")}
                className="inline-flex min-h-12 items-center justify-center rounded-sm border border-brand px-5 font-medium text-brand hover:bg-brand hover:text-paper"
              >
                {ui.vi.viewMenu}
              </a>
              <a
                href={homePath.en}
                lang="en"
                className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-ink-soft underline underline-offset-4 hover:text-ink"
              >
                {ui.en.notFoundBack}
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
