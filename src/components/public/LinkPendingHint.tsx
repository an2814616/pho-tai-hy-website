"use client";

import { useLinkStatus } from "next/link";

/**
 * Phản hồi ngay khi bấm một món mà mạng chậm (chi tiết món phải hỏi máy chủ): thẻ mờ đi + vòng xoay nhỏ.
 * Đặt *bên trong* `<Link>` của thẻ; phủ cả thẻ nhờ thẻ `li` có `relative`. Luôn render (không xô bố cục),
 * chỉ đổi độ mờ; chờ 150ms mới hiện để mạng nhanh không bị nháy.
 */
export function LinkPendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-paper/55 transition-opacity ${
        pending ? "opacity-100 delay-150 duration-200" : "opacity-0 duration-100"
      }`}
    >
      <span className="size-7 animate-spin rounded-full border-[3px] border-brand/25 border-t-brand motion-reduce:animate-none" />
    </span>
  );
}
