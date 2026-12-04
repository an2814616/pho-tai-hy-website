"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, TextField } from "../FormFields";

/** Tự đổi mật khẩu. Không giữ lại mật khẩu đã nhập khi lỗi. */
export function ChangePasswordForm({
  action,
  minLength,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  minLength: number;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="max-w-md space-y-4 rounded-xl border border-stone-200 bg-white p-4" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      <TextField
        name="currentPassword"
        label="Mật khẩu hiện tại"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <TextField
        name="newPassword"
        label="Mật khẩu mới"
        type="password"
        autoComplete="new-password"
        minLength={minLength}
        hint={`Tối thiểu ${minLength} ký tự. Nên dùng cụm từ dài dễ nhớ.`}
        error={errors.newPassword}
      />
      <TextField
        name="confirmPassword"
        label="Nhập lại mật khẩu mới"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Đang đổi…" : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
