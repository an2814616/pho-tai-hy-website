"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { CANCEL_NOTE_MAX, CANCEL_REASON_LABEL, CANCEL_REASONS } from "@/server/orders/cancel";
import { FormMessage } from "../FormFields";

/**
 * Huỷ đơn: mở ra → chọn lý do (bắt buộc) + ghi chú nội bộ → "Xác nhận huỷ".
 * Khách thấy câu lịch sự theo lý do, không thấy ghi chú.
 */
export function CancelForm({
  action,
  orderId,
  orderCode,
  from,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  orderId: string;
  orderCode: string;
  from: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const noteError = state.fieldErrors?.note;
  const reasonError = state.fieldErrors?.reason;

  return (
    <details
      className="group mt-3 rounded-lg border border-red-200 open:bg-red-50/40"
      data-cancel-form
      open={state.status === "error" ? true : undefined}
    >
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg px-4 text-sm font-semibold text-red-800 hover:bg-red-50 marker:hidden">
        Huỷ đơn…
      </summary>
      {/* key: React đặt lại form sau mỗi lần gửi → dựng lại với lựa chọn đã nhập khi có lỗi */}
      <form key={JSON.stringify(state.values ?? {})} action={formAction} className="space-y-3 px-4 pb-4">
        <input type="hidden" name="id" value={orderId} />
        <input type="hidden" name="from" value={from} />
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-stone-900">Lý do huỷ đơn {orderCode}</legend>
          <div className="grid gap-1 sm:grid-cols-2">
            {CANCEL_REASONS.map((reason) => (
              <label key={reason} className="flex min-h-11 items-center gap-2 text-sm text-stone-800">
                <input
                  type="radio"
                  name="reason"
                  value={reason}
                  required
                  defaultChecked={state.values?.reason === reason}
                  className="size-4 accent-red-700"
                />
                {CANCEL_REASON_LABEL[reason]}
              </label>
            ))}
          </div>
          {reasonError && <p className="mt-1 text-sm text-red-700">{reasonError}</p>}
        </fieldset>
        <div>
          <label htmlFor={`cancel-note-${orderId}`} className="block text-sm font-medium text-stone-900">
            Ghi chú nội bộ (khách không thấy)
          </label>
          <textarea
            id={`cancel-note-${orderId}`}
            name="note"
            rows={2}
            maxLength={CANCEL_NOTE_MAX}
            defaultValue={typeof state.values?.note === "string" ? state.values.note : ""}
            aria-invalid={noteError ? true : undefined}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          {noteError && <p className="mt-1 text-sm text-red-700">{noteError}</p>}
        </div>
        <FormMessage message={state.status === "error" && !state.fieldErrors ? state.message : undefined} />
        <p className="text-xs text-stone-600">Nhớ gọi báo khách. Khách sẽ thấy đơn đã huỷ và lý do trên trang theo dõi đơn.</p>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
        >
          {pending ? "Đang huỷ…" : "Xác nhận huỷ"}
        </button>
      </form>
    </details>
  );
}
