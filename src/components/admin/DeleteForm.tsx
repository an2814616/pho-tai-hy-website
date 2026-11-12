"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage } from "./FormFields";

/** Nút xoá có hộp xác nhận; hiện lỗi từ server (vd. danh mục còn món). */
export function DeleteForm({
  action,
  id,
  confirmText,
  label = "Xoá",
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  confirmText: string;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      className="space-y-2"
    >
      <input type="hidden" name="id" value={id} />
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? "Đang xoá…" : label}
      </button>
    </form>
  );
}
