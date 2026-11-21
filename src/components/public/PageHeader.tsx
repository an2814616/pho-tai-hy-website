import type { ReactNode } from "react";

/**
 * Đầu trang không ảnh (Giỏ hàng, Theo dõi đơn, Hỏi đáp, Chính sách): tiêu đề chữ kem đặt thẳng trên "mặt bàn"
 * (`TableSurface`), nội dung trang nằm trong tờ giấy bên dưới. Thấp, không tải ảnh – không đẩy nội dung xuống
 * trên điện thoại. Chỉ dùng trên nền tối.
 */
export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <header className="px-2 pb-7 pt-9 sm:px-0 md:pb-10 md:pt-14">
      {eyebrow && (
        <p className="mb-2.5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-brass-light md:mb-3 md:tracking-[0.2em]">
          <span aria-hidden="true" className="h-px w-6 bg-brass-light/70 md:w-8" />
          {eyebrow}
        </p>
      )}
      <h1 className="font-display text-[2.2rem] font-medium leading-[1.08] tracking-tight text-balance text-paper md:text-6xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl leading-relaxed text-paper/80 md:mt-4 md:text-lg">{intro}</p>}
    </header>
  );
}
