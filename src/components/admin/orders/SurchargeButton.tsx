"use client";

import { useFormStatus } from "react-dom";

/** Nút bật/tắt phụ phí trong `<form action={setSurcharge.bind(null, …)}>` – hỏi lại trước khi bật. */
export function SurchargeButton({ turnOn, label, confirmText }: { turnOn: boolean; label: string; confirmText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
      className={`min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${
        turnOn ? "bg-sky-700 text-white hover:bg-sky-800" : "bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50"
      }`}
    >
      {pending ? "Đang lưu…" : label}
    </button>
  );
}
