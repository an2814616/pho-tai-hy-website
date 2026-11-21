import type { ReactNode } from "react";

/**
 * Đầu trang "làm việc" không ảnh (Giỏ hàng, Theo dõi đơn, Hỏi đáp, Chính sách): tấm nâu sẫm bo góc có hoạ tiết hoa hồi
 * (`.brand-band` trong globals.css) – cùng không khí với các trang có ảnh (PhotoPageHeader) nhưng thấp, không tải ảnh,
 * không đẩy nút / nội dung chính xuống trên điện thoại. Nằm trong khung nội dung của trang.
 */
export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <header className="brand-band mb-8 overflow-hidden rounded-lg px-5 py-6 shadow-card md:mb-12 md:px-10 md:py-10">
      {eyebrow && (
        <p className="mb-2.5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-brass-light md:mb-3 md:tracking-[0.2em]">
          <span aria-hidden="true" className="h-px w-6 bg-brass-light/70 md:w-8" />
          {eyebrow}
        </p>
      )}
      <h1 className="font-display text-[2rem] font-medium leading-[1.1] tracking-tight text-balance text-paper md:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl leading-relaxed text-paper/80 md:mt-4 md:text-lg">{intro}</p>}
    </header>
  );
}
