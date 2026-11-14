"use client";

import { useFormStatus } from "react-dom";

/**
 * Nút đổi trạng thái đơn trong một `<form action={...}>` (chạy cả khi chưa tải JS).
 * `confirmText`: hỏi lại trước khi gửi (dùng cho Huỷ đơn). Vô hiệu khi đang gửi để tránh bấm lặp.
 */
export function StatusButton({
  label,
  tone,
  confirmText,
  orderCode,
}: {
  label: string;
  tone: "primary" | "danger" | "neutral";
  confirmText?: string;
  orderCode: string;
}) {
  const { pending } = useFormStatus();
  const toneClass = {
    primary: "bg-red-700 text-white hover:bg-red-800",
    danger: "bg-white text-red-800 ring-1 ring-red-200 hover:bg-red-50",
    neutral: "bg-stone-800 text-white hover:bg-stone-900",
  }[tone];

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${label} đơn ${orderCode}`}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
      className={`min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${toneClass}`}
    >
      {pending ? "Đang lưu…" : label}
    </button>
  );
}
