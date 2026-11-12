"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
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
