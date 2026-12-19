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
 * Dùng font + nền tối + hoạ tiết của quán; song ngữ vì chưa biết khách đang xem tiếng nào.
 */
export default function GlobalNotFound() {
  return (
    <html lang="vi" className={`${fontVariables} h-full antialiased`}>
      <body className="site-dark flex min-h-full flex-col">
        <header className="border-b border-paper/15">
          <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
            {/* Biển hiệu đỏ như logo đầu trang của web. */}
            <a
              href={homePath.vi}
              className="inline-flex min-h-11 items-center gap-2.5 rounded-sm bg-brand px-3 font-display text-xl font-medium text-paper transition-colors hover:bg-brand-dark"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo-mark.png" alt="" width={421} height={601} className="h-10 w-auto" />
              Phở Tài Hy
            </a>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
          <div className="flex w-full max-w-md flex-col items-center rounded-lg bg-card px-6 py-10 text-center shadow-card ring-1 ring-paper/10 sm:py-14">
            <BowlMotif className="steam-rise w-24 text-brass-light/70" />
            <p className="mt-4 font-display text-6xl font-medium text-brass-light">404</p>
            <h1 className="mt-2 font-display text-2xl font-medium">{ui.vi.notFoundTitle}</h1>
            <p lang="en" className="mt-1 text-paper/75">
              {ui.en.notFoundTitle}
            </p>
            <div className="mt-8 grid w-full gap-3">
              <a
                href={homePath.vi}
                className="inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
              >
                {ui.vi.notFoundBack}
              </a>
              <a
                href={menuPath("vi")}
                className="inline-flex min-h-12 items-center justify-center rounded-sm bg-card px-5 font-medium text-brass-light shadow-card ring-1 ring-brass-light transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-[0.97]"
              >
                {ui.vi.viewMenu}
              </a>
              <a
                href={homePath.en}
                lang="en"
                className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-paper/75 underline underline-offset-4 hover:text-paper"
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
