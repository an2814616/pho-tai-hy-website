import type { ReactNode } from "react";

/**
 * Khung mở / thu gọn trong CMS (bước 48): bấm tiêu đề để mở hoặc gấp phần chỉnh sửa – trang dài gọn lại, chỉ mở phần
 * đang cần sửa. Dùng `<details>` nên chạy cả khi chưa tải JS; ô nhập trong phần đang gấp vẫn được gửi khi bấm Lưu.
 * `defaultOpen` đổi từ false → true (vd. có lỗi sau khi lưu) thì khung tự mở ra.
 */
export function Panel({
  title,
  description,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  /** Nhãn nhỏ cạnh tiêu đề, vd. "Có lỗi", "3 ảnh" */
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-stone-200 bg-white shadow-xs">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 hover:bg-stone-50 md:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 text-base font-semibold text-stone-900 md:text-lg">
            {title}
            {badge}
          </span>
          {description && <span className="mt-0.5 block text-sm text-stone-600">{description}</span>}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="shrink-0 text-stone-500 transition-transform group-open:rotate-180"
        >
          <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="space-y-4 border-t border-stone-100 px-4 pb-5 pt-4 md:px-5">{children}</div>
    </details>
  );
}
