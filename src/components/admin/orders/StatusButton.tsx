"use client";

import { useFormStatus } from "react-dom";

/**
 * Nút đổi trạng thái đơn trong một `<form action={...}>` (chạy cả khi chưa tải JS).
 * Vô hiệu khi đang gửi để tránh bấm lặp. Huỷ đơn dùng `CancelForm` (bắt buộc lý do).
 */
export function StatusButton({
  label,
  tone,
  orderCode,
}: {
  label: string;
  tone: "primary" | "neutral";
  orderCode: string;
}) {
  const { pending } = useFormStatus();
  const toneClass = {
    primary: "bg-red-700 text-white hover:bg-red-800 active:bg-red-900",
    neutral: "bg-stone-800 text-white hover:bg-stone-900",
  }[tone];

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${label} đơn ${orderCode}`}
      className={`min-h-12 w-full rounded-lg px-5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 sm:w-auto ${toneClass}`}
    >
      {pending ? "Đang lưu…" : label}
    </button>
  );
}
