"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { ConfirmSubmitButton } from "../ConfirmDialog";
import { FormMessage, TextField } from "../FormFields";
import { PasswordChoice } from "./PasswordChoice";
import { RoleSelect } from "./RoleSelect";
import { SecretBox } from "./SecretBox";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export type UserRowData = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "EDITOR";
  disabled: boolean;
  activeSessions: number;
  createdLabel: string;
  lastSignInLabel: string | null;
};

const smallButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg border px-4 text-sm font-medium disabled:opacity-60";

/** Một tài khoản: sửa tên/vai trò, khoá/mở khoá, đặt lại mật khẩu. Dòng của chính mình chỉ sửa được tên. */
export function UserRow({
  user,
  isSelf,
  update,
  setDisabled,
  resetPassword,
  minPasswordLength,
}: {
  user: UserRowData;
  isSelf: boolean;
  update: Action;
  setDisabled: Action;
  resetPassword: Action;
  minPasswordLength: number;
}) {
  const [saved, saveAction, saving] = useActionState(update, INITIAL_FORM_STATE);
  const [locked, lockAction, locking] = useActionState(setDisabled, INITIAL_FORM_STATE);
  const [reset, resetAction, resetting] = useActionState(resetPassword, INITIAL_FORM_STATE);
  const values = saved.status === "error" ? (saved.values ?? {}) : {};
  const errors = saved.fieldErrors ?? {};
  const formKey = saved.status === "error" ? JSON.stringify(saved.values) : `${user.name}|${user.role}`;

  return (
    <li
      data-user-row="true"
      data-user-id={user.id}
      data-email={user.email}
      data-disabled={user.disabled}
      className={`space-y-3 rounded-xl border p-4 ${user.disabled ? "border-stone-200 bg-stone-100" : "border-stone-200 bg-white"}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-semibold text-stone-900">
            {user.email}
            {isSelf && <span className="ml-2 text-xs font-normal text-stone-500">(bạn)</span>}
          </p>
          <p className="text-xs text-stone-500">
            Tạo {user.createdLabel} · Đăng nhập gần nhất: {user.lastSignInLabel ?? "chưa"} · Đang đăng nhập trên{" "}
            {user.activeSessions} thiết bị
          </p>
        </div>
        {user.disabled && (
          <span className="rounded-full bg-stone-300 px-3 py-1 text-xs font-semibold text-stone-800">Đã khoá</span>
        )}
      </div>

      <form key={formKey} action={saveAction} className="grid items-start gap-3 md:grid-cols-[1fr_1fr_auto]" noValidate>
        <input type="hidden" name="id" value={user.id} />
        <TextField
          name="name"
          id={`name-${user.id}`}
          label="Tên hiển thị"
          defaultValue={String(values.name ?? user.name)}
          maxLength={80}
          error={errors.name}
        />
        <RoleSelect id={`role-${user.id}`} defaultValue={String(values.role ?? user.role)} error={errors.role} disabled={isSelf} />
        <button type="submit" disabled={saving} className={`${smallButton} mt-6 border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100`}>
          {saving ? "Đang lưu…" : "Lưu"}
        </button>
      </form>
      <FormMessage message={saved.message} tone={saved.status === "success" ? "success" : "error"} />

      {!isSelf && (
        <div className="flex flex-wrap items-start gap-3 border-t border-stone-200 pt-3">
          <form action={lockAction}>
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="disable" value={user.disabled ? "false" : "true"} />
            <ConfirmSubmitButton
              title={user.disabled ? `Mở khoá tài khoản ${user.email}?` : `Khoá tài khoản ${user.email}?`}
              description={
                user.disabled
                  ? "Người này đăng nhập lại được với mật khẩu hiện có."
                  : "Người này bị đăng xuất ngay và không đăng nhập được nữa cho tới khi mở khoá."
              }
              confirmLabel={user.disabled ? "Mở khoá" : "Khoá tài khoản"}
              tone={user.disabled ? "primary" : "danger"}
              disabled={locking}
              className={`${smallButton} ${
                user.disabled ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50" : "border-red-200 text-red-700 hover:bg-red-50"
              }`}
            >
              {user.disabled ? "Mở khoá" : "Khoá tài khoản"}
            </ConfirmSubmitButton>
          </form>
          {!user.disabled && (
            // Thu gọn: bấm "Đặt lại mật khẩu" mới mở phần chọn tự đặt / sinh ngẫu nhiên.
            <details className="group w-full rounded-lg border border-stone-200 open:bg-stone-50 sm:w-auto sm:min-w-[28rem]">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-stone-800 marker:hidden">
                Đặt lại mật khẩu
                <span aria-hidden="true" className="text-stone-400 transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <form action={resetAction} className="space-y-3 border-t border-stone-200 p-3" noValidate>
                <input type="hidden" name="id" value={user.id} />
                <PasswordChoice
                  idPrefix={`reset-${user.id}`}
                  minLength={minPasswordLength}
                  defaultMode={reset.status === "error" ? String(reset.values?.passwordMode ?? "") : undefined}
                  errors={reset.fieldErrors}
                  generateHint="Mật khẩu 16 ký tự sẽ hiện một lần bên dưới để anh/chị chép gửi cho họ."
                />
                <ConfirmSubmitButton
                  title={`Đặt lại mật khẩu cho ${user.email}?`}
                  description="Mật khẩu cũ hết tác dụng và người này bị đăng xuất trên mọi thiết bị."
                  confirmLabel="Đặt lại mật khẩu"
                  tone="primary"
                  disabled={resetting}
                  className={`${smallButton} border-stone-300 bg-white text-stone-800 hover:bg-stone-100`}
                >
                  {resetting ? "Đang đặt lại…" : "Lưu mật khẩu mới"}
                </ConfirmSubmitButton>
              </form>
            </details>
          )}
          <div className="w-full space-y-2 empty:hidden">
            <FormMessage message={locked.message} tone={locked.status === "success" ? "success" : "error"} />
            {reset.status === "error" && <FormMessage message={reset.message} />}
            {reset.status === "success" &&
              (reset.secret ? (
                <SecretBox label={reset.message ?? "Mật khẩu tạm mới"} secret={reset.secret} />
              ) : (
                <FormMessage message={reset.message} tone="success" />
              ))}
          </div>
        </div>
      )}
    </li>
  );
}
