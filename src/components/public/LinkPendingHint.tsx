"use client";

import { useLinkStatus } from "next/link";

/**
 * Phản hồi ngay khi bấm một món mà mạng chậm (chi tiết món phải hỏi máy chủ): thẻ mờ đi + vòng xoay nhỏ.
 * Đặt *bên trong* `<Link>` của thẻ; phủ cả thẻ nhờ thẻ `li` có `relative`. Luôn render (không xô bố cục),
 * chỉ đổi độ mờ; chờ 150ms mới hiện để mạng nhanh không bị nháy.
 * Vòng xoay chỉ quay khi đang chờ: trang Thực đơn có ~55 thẻ – 55 animation vô hạn chạy ngầm (dù trong suốt) bắt trình
 * duyệt tính lại style mỗi khung hình, làm giật lúc lật trang.
 */
export function LinkPendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-table/55 transition-opacity ${
        pending ? "opacity-100 delay-150 duration-200" : "opacity-0 duration-100"
      }`}
    >
      <span
        className={`size-7 rounded-full border-[3px] border-brass-light/25 border-t-brass-light ${pending ? "animate-spin motion-reduce:animate-none" : ""}`}
      />
    </span>
  );
}
