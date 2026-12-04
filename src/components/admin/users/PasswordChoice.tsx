"use client";

import { useState } from "react";
import { TextField } from "../FormFields";

/**
 * Chọn cách đặt mật khẩu khi tạo / đặt lại tài khoản: **tự đặt** (mặc định, hiện 2 ô nhập) hoặc **sinh ngẫu nhiên**.
 * Ẩn/hiện ô nhập bằng CSS (`has-[…:checked]`) nên vẫn đúng sau khi React reset form. Mật khẩu không bao giờ
 * được điền lại từ server (lỗi → ô trống).
 */
export function PasswordChoice({
  idPrefix,
  minLength,
  defaultMode = "manual",
  errors = {},
  generateHint,
}: {
  idPrefix: string;
  minLength: number;
  defaultMode?: string;
  errors?: Partial<Record<string, string>>;
  generateHint: string;
}) {
  const [show, setShow] = useState(false);
  const mode = defaultMode === "generate" ? "generate" : "manual";
  const choice =
    "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800 has-[:checked]:border-red-700 has-[:checked]:bg-red-50 has-[:checked]:text-red-900 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-red-700/20";

  return (
    <fieldset className="group/pw space-y-3">
      <legend className="mb-1 text-sm font-medium text-stone-800">Mật khẩu</legend>
      <div className="flex flex-wrap gap-2">
        <label className={choice}>
          <input type="radio" name="passwordMode" value="manual" defaultChecked={mode === "manual"} className="size-4 accent-red-700" />
          Tự đặt mật khẩu
        </label>
        <label className={choice}>
          <input
            type="radio"
            name="passwordMode"
            value="generate"
            data-generate
            defaultChecked={mode === "generate"}
            className="size-4 accent-red-700"
          />
          Sinh ngẫu nhiên
        </label>
      </div>
      {errors.passwordMode && <p className="text-sm text-red-700">{errors.passwordMode}</p>}

      <p className="hidden text-xs text-stone-500 group-has-[[data-generate]:checked]/pw:block">{generateHint}</p>

      <div className="grid gap-3 sm:grid-cols-2 group-has-[[data-generate]:checked]/pw:hidden">
        <TextField
          name="password"
          id={`${idPrefix}-password`}
          label="Mật khẩu *"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          minLength={minLength}
          maxLength={128}
          hint={`Tối thiểu ${minLength} ký tự. Nên dùng cụm từ dài dễ nhớ, vd. "pho bo tai lan 2026".`}
          error={errors.password}
        />
        <TextField
          name="passwordConfirm"
          id={`${idPrefix}-password-confirm`}
          label="Nhập lại mật khẩu *"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          maxLength={128}
          error={errors.passwordConfirm}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-pressed={show}
          className="inline-flex min-h-11 items-center justify-self-start rounded-lg px-2 text-sm font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900 sm:col-span-2"
        >
          {show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        </button>
      </div>
    </fieldset>
  );
}
