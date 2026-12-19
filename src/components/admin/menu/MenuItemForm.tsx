"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import {
  CheckboxField,
  FormMessage,
  primaryButtonClass,
  secondaryButtonClass,
  TextAreaField,
  TextField,
  FormActions,
} from "../FormFields";
import { SlugField } from "../SlugField";
import { ImagePicker, type ImageOption } from "./ImagePicker";

export type MenuItemFormValues = {
  id?: string;
  nameVi: string;
  nameEn: string;
  slug: string;
  descriptionVi: string;
  descriptionEn: string;
  price: string;
  priceMax: string;
  categoryId: string;
  imageId: string;
  isActive: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
};

type CategoryOption = { id: string; nameVi: string; isActive: boolean };

export function MenuItemForm({
  action,
  initial,
  categories,
  images,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: MenuItemFormValues;
  categories: CategoryOption[];
  images: ImageOption[];
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  // Khi lỗi, React reset form → dùng lại giá trị vừa nhập do server trả về.
  const values = { ...initial, ...state.values } as MenuItemFormValues;
  const errors = state.fieldErrors ?? {};
  const [nameVi, setNameVi] = useState(values.nameVi);
  const isEdit = Boolean(initial.id);
  const formKey = state.values ? JSON.stringify(state.values) : "initial";

  return (
    <form key={formKey} action={formAction} className="max-w-3xl space-y-5" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage message={state.message} />

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="nameVi"
          label="Tên món tiếng Việt *"
          defaultValue={values.nameVi}
          onChange={(event) => setNameVi(event.target.value)}
          maxLength={100}
          required
          error={errors.nameVi}
        />
        <TextField
          name="nameEn"
          label="Tên món tiếng Anh"
          defaultValue={values.nameEn}
          maxLength={100}
          hint="Để trống thì trang tiếng Anh hiện tên tiếng Việt."
          error={errors.nameEn}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="price"
          label="Giá từ (VNĐ) *"
          defaultValue={values.price}
          inputMode="numeric"
          placeholder="vd. 45000"
          hint="Gõ 45000 hoặc 45.000 đều được."
          required
          error={errors.price}
        />
        <TextField
          name="priceMax"
          label="Đến (VNĐ), nếu có"
          defaultValue={values.priceMax}
          inputMode="numeric"
          placeholder="vd. 65000"
          hint="Món một giá thì để trống. Phở chọn thịt: từ 55000 đến 65000 → web hiện 55K–65K."
          error={errors.priceMax}
        />
        <div>
          <label htmlFor="categoryId" className="mb-1 block text-sm font-medium text-stone-800">
            Danh mục *
          </label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={values.categoryId}
            aria-invalid={errors.categoryId ? true : undefined}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-red-700 focus:outline-none"
          >
            <option value="">— Chọn danh mục —</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nameVi}
                {category.isActive ? "" : " (đang ẩn)"}
              </option>
            ))}
          </select>
          {errors.categoryId && <p className="mt-1 text-sm text-red-700">{errors.categoryId}</p>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TextAreaField
          name="descriptionVi"
          label="Mô tả tiếng Việt"
          hint="Câu đầu viết ngắn, đủ ý. Món có ảnh và mô tả từ 100 chữ trở lên thì Google mới đưa trang món lên tìm kiếm."
          defaultValue={values.descriptionVi}
          maxLength={2000}
          error={errors.descriptionVi}
        />
        <TextAreaField
          name="descriptionEn"
          label="Mô tả tiếng Anh"
          defaultValue={values.descriptionEn}
          maxLength={2000}
          error={errors.descriptionEn}
        />
      </div>

      <ImagePicker images={images} defaultValue={values.imageId ?? ""} error={errors.imageId} />

      <SlugField
        defaultValue={values.slug}
        savedSlug={isEdit ? initial.slug : undefined}
        nameVi={nameVi}
        publicPrefix="/thuc-don/"
        error={errors.slug}
      />

      <div className="grid gap-3 md:grid-cols-3">
        <CheckboxField
          name="isActive"
          label="Hiện trên website"
          description="Bỏ chọn để tạm ẩn món (thay vì xoá)."
          defaultChecked={values.isActive}
        />
        <CheckboxField
          name="isAvailable"
          label="Còn món"
          description="Bỏ chọn khi hết món trong ngày."
          defaultChecked={values.isAvailable}
        />
        <CheckboxField
          name="isFeatured"
          label="★ Món nổi bật"
          description="Gắn nhãn nổi bật trên thực đơn."
          defaultChecked={values.isFeatured}
        />
      </div>

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm món"}
        </button>
        <Link href="/admin/menu" className={secondaryButtonClass}>
          Huỷ
        </Link>
      </FormActions>
    </form>
  );
}
