"use client";

import { useFormStatus } from "react-dom";
import { ConfirmSubmitButton } from "../ConfirmDialog";

/** Nút bật/tắt phụ phí trong `<form action={setSurcharge.bind(null, …)}>` – hỏi lại (hộp xác nhận của CMS) trước khi bật. */
export function SurchargeButton({ turnOn, label, confirmText }: { turnOn: boolean; label: string; confirmText?: string }) {
  const { pending } = useFormStatus();
  const className = `min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${
    turnOn ? "bg-sky-700 text-white hover:bg-sky-800" : "bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50"
  }`;
  const text = pending ? "Đang lưu…" : label;

  if (!confirmText) {
    return (
      <button type="submit" disabled={pending} className={className}>
        {text}
      </button>
    );
  }
  return (
    <ConfirmSubmitButton
      title={confirmText}
      description="Chỉ áp cho đơn giao đặt sau khi bật – khách thấy dòng phụ phí trước khi đặt. Đơn đã đặt không đổi."
      confirmLabel={label}
      tone="primary"
      disabled={pending}
      className={className}
    >
      {text}
    </ConfirmSubmitButton>
  );
}
