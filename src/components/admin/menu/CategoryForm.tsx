"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { CATEGORY_LAYOUT_LABEL, CATEGORY_LAYOUTS, type CategoryLayout } from "@/lib/menu-layout";
import {
  CheckboxField,
  FormMessage,
  primaryButtonClass,
  secondaryButtonClass,
  TextField,
} from "../FormFields";
import { SlugField } from "../SlugField";

export type CategoryFormValues = {
  id?: string;
  nameVi: string;
  nameEn: string;
  slug: string;
  isActive: boolean;
  layout: CategoryLayout;
};

export function CategoryForm({
  action,
  initial,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: CategoryFormValues;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  // Khi lỗi, React reset form → dùng lại giá trị vừa nhập do server trả về.
  const values = { ...initial, ...state.values } as CategoryFormValues;
  const errors = state.fieldErrors ?? {};
  const [nameVi, setNameVi] = useState(values.nameVi);
  const isEdit = Boolean(initial.id);

  return (
    <form action={formAction} className="max-w-2xl space-y-5" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage message={state.message} />

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="nameVi"
          label="Tên tiếng Việt *"
          defaultValue={values.nameVi}
          onChange={(event) => setNameVi(event.target.value)}
          maxLength={100}
          required
          error={errors.nameVi}
        />
        <TextField
          name="nameEn"
          label="Tên tiếng Anh"
          defaultValue={values.nameEn}
          maxLength={100}
          hint="Để trống thì trang tiếng Anh hiện tên tiếng Việt."
          error={errors.nameEn}
        />
      </div>

      <SlugField
        key={state.values ? JSON.stringify(state.values) : "initial"}
        defaultValue={values.slug}
        savedSlug={isEdit ? initial.slug : undefined}
        nameVi={nameVi}
        publicPrefix="/thuc-don#"
        error={errors.slug}
      />

      <fieldset key={state.values ? JSON.stringify(state.values) : "initial-layout"}>
        <legend className="text-sm font-medium text-stone-900">Kiểu hiển thị trên thực đơn</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CATEGORY_LAYOUTS.map((layout) => (
            <label
              key={layout}
              className="flex min-h-11 cursor-pointer gap-2.5 rounded-lg border border-stone-300 bg-white p-3 text-sm has-[:checked]:border-red-700 has-[:checked]:bg-red-50"
            >
              <input
                type="radio"
                name="layout"
                value={layout}
                defaultChecked={values.layout === layout}
                className="mt-0.5 size-4 shrink-0 accent-red-700"
              />
              <span>
                <span className="block font-medium text-stone-900">{CATEGORY_LAYOUT_LABEL[layout].label}</span>
                <span className="mt-0.5 block text-stone-600">{CATEGORY_LAYOUT_LABEL[layout].hint}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.layout && <p className="mt-1 text-sm text-red-700">{errors.layout}</p>}
      </fieldset>

      <CheckboxField
        name="isActive"
        label="Hiện trên website"
        description="Bỏ chọn để ẩn cả danh mục (các món bên trong cũng không hiện)."
        defaultChecked={values.isActive}
      />

      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm danh mục"}
        </button>
        <Link href="/admin/menu" className={secondaryButtonClass}>
          Huỷ
        </Link>
      </div>
    </form>
  );
}
