"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, TextField } from "../FormFields";
import { RoleSelect } from "./RoleSelect";
import { SecretBox } from "./SecretBox";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Thêm tài khoản: hệ thống sinh mật khẩu tạm, hiện một lần sau khi tạo. */
export function CreateUserForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const errors = state.fieldErrors ?? {};
  const str = (key: string) => String(values[key] ?? "");
  const formKey = state.status === "error" ? JSON.stringify(state.values) : "fresh";

  return (
    <form key={formKey} action={formAction} className="space-y-4 rounded-xl border border-stone-200 bg-white p-4" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      {state.status === "success" && state.secret && <SecretBox label="Mật khẩu tạm" secret={state.secret} />}
      <div className="grid gap-4 md:grid-cols-3">
        <TextField name="name" label="Tên hiển thị *" defaultValue={str("name")} maxLength={80} error={errors.name} />
        <TextField
          name="email"
          label="Email đăng nhập *"
          type="email"
          autoComplete="off"
          defaultValue={str("email")}
          maxLength={254}
          error={errors.email}
        />
        <RoleSelect id="new-role" defaultValue={str("role") || "EDITOR"} error={errors.role} />
      </div>
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Đang tạo…" : "Tạo tài khoản"}
      </button>
    </form>
  );
}
