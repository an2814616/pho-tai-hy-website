"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormActions, FormMessage, primaryButtonClass, secondaryButtonClass, TextField } from "../FormFields";

type Row = { key: string; id: string; nameVi: string; nameEn: string; price: string; isAvailable: boolean };

export type OptionGroupFormValues = {
  id?: string;
  nameVi: string;
  nameEn: string;
  maxSelect: string;
  isActive: boolean;
  categoryIds: string[];
  options: { id: string; nameVi: string; nameEn: string; price: string; isAvailable: boolean }[];
};

let nextKey = 0;
const newKey = () => `row-${++nextKey}`;

const cellInput =
  "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-3 focus:ring-red-700/15 aria-[invalid=true]:border-red-600 aria-[invalid=true]:bg-red-50/40";

/**
 * Form nhóm tuỳ chọn (topping / sở thích – ADR 0004). Toàn bộ ô là controlled nên báo lỗi không mất dữ liệu;
 * danh sách lựa chọn gửi dạng JSON trong ô ẩn. Thứ tự dòng = thứ tự khách thấy.
 */
export function OptionGroupForm({
  action,
  initial,
  categories,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: OptionGroupFormValues;
  categories: { id: string; nameVi: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  const [nameVi, setNameVi] = useState(initial.nameVi);
  const [nameEn, setNameEn] = useState(initial.nameEn);
  const [maxSelect, setMaxSelect] = useState(initial.maxSelect);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [categoryIds, setCategoryIds] = useState<string[]>(initial.categoryIds);
  const [rows, setRows] = useState<Row[]>(() =>
    (initial.options.length > 0 ? initial.options : [{ id: "", nameVi: "", nameEn: "", price: "", isAvailable: true }]).map(
      (o) => ({ ...o, key: newKey() }),
    ),
  );
  const isEdit = Boolean(initial.id);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const move = (index: number, delta: number) =>
    setRows((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const payload = JSON.stringify(
    rows.map(({ id, nameVi: vi, nameEn: en, price, isAvailable: available }) => ({
      id,
      nameVi: vi,
      nameEn: en,
      price,
      isAvailable: available,
    })),
  );

  return (
    <form action={formAction} className="max-w-3xl space-y-6" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="options" value={payload} />
      <FormMessage message={state.message} />

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="nameVi"
          label="Tên nhóm (tiếng Việt) *"
          value={nameVi}
          onChange={(e) => setNameVi(e.target.value)}
          maxLength={60}
          placeholder="vd. Thêm topping, Sở thích phục vụ"
          error={errors.nameVi}
        />
        <TextField
          name="nameEn"
          label="Tên nhóm (tiếng Anh)"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          maxLength={60}
          placeholder="vd. Extra toppings"
          hint="Để trống thì trang tiếng Anh hiện tên tiếng Việt."
          error={errors.nameEn}
        />
      </div>

      <TextField
        name="maxSelect"
        label="Khách chọn tối đa"
        inputMode="numeric"
        value={maxSelect}
        onChange={(e) => setMaxSelect(e.target.value)}
        maxLength={2}
        placeholder="Để trống = không giới hạn"
        hint="Nhập 1 nếu khách chỉ được chọn một (vd. Bánh mềm / Bánh cứng). Để trống nếu chọn bao nhiêu cũng được."
        error={errors.maxSelect}
      />

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-stone-800">Áp dụng cho danh mục</legend>
        <p className="mb-2 text-xs text-stone-500">Khách thêm món thuộc các danh mục được chọn sẽ thấy nhóm này.</p>
        {categories.length === 0 ? (
          <p className="text-sm text-stone-500">Chưa có danh mục nào.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((category) => (
              <label
                key={category.id}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 has-checked:border-red-200 has-checked:bg-red-50/40"
              >
                <input
                  type="checkbox"
                  name="categoryIds"
                  value={category.id}
                  checked={categoryIds.includes(category.id)}
                  onChange={(e) =>
                    setCategoryIds((current) =>
                      e.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id),
                    )
                  }
                  className="h-5 w-5 accent-red-700"
                />
                <span className="text-sm font-medium text-stone-800">{category.nameVi}</span>
              </label>
            ))}
          </div>
        )}
        {errors.categoryIds && <p className="mt-1 text-sm text-red-700">{errors.categoryIds}</p>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium text-stone-800">Các lựa chọn *</legend>
        <p className="text-xs text-stone-500">
          Giá cộng thêm cho 1 phần món. Để 0 cho sở thích miễn phí (vd. Ít hành, Không giá). Bỏ chọn &ldquo;Còn&rdquo; khi tạm hết.
        </p>
        {errors.options && <p className="text-sm text-red-700">{errors.options}</p>}
        <ol className="space-y-3">
          {rows.map((row, index) => {
            const err = (field: string) => errors[`options.${index}.${field}`];
            return (
              <li key={row.key} data-option-row className="rounded-xl border border-stone-200 bg-white p-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_8rem]">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor={`${row.key}-vi`}>
                      Tên (tiếng Việt) *
                    </label>
                    <input
                      id={`${row.key}-vi`}
                      value={row.nameVi}
                      onChange={(e) => update(row.key, { nameVi: e.target.value })}
                      maxLength={60}
                      placeholder="vd. Thêm tái"
                      aria-invalid={err("nameVi") ? true : undefined}
                      className={cellInput}
                    />
                    {err("nameVi") && <p className="mt-1 text-sm text-red-700">{err("nameVi")}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor={`${row.key}-en`}>
                      Tên (tiếng Anh)
                    </label>
                    <input
                      id={`${row.key}-en`}
                      value={row.nameEn}
                      onChange={(e) => update(row.key, { nameEn: e.target.value })}
                      maxLength={60}
                      placeholder="vd. Extra rare beef"
                      className={cellInput}
                    />
                    {err("nameEn") && <p className="mt-1 text-sm text-red-700">{err("nameEn")}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor={`${row.key}-price`}>
                      Giá thêm (đ)
                    </label>
                    <input
                      id={`${row.key}-price`}
                      value={row.price}
                      onChange={(e) => update(row.key, { price: e.target.value })}
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="0"
                      aria-invalid={err("price") ? true : undefined}
                      className={cellInput}
                    />
                    {err("price") && <p className="mt-1 text-sm text-red-700">{err("price")}</p>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-stone-800">
                    <input
                      type="checkbox"
                      checked={row.isAvailable}
                      onChange={(e) => update(row.key, { isAvailable: e.target.checked })}
                      className="h-5 w-5 accent-red-700"
                    />
                    Còn (bỏ chọn khi tạm hết)
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label={`Đưa "${row.nameVi || "lựa chọn"}" lên`}
                      className="min-h-11 min-w-11 rounded-lg text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50 disabled:opacity-40"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                      aria-label={`Đưa "${row.nameVi || "lựa chọn"}" xuống`}
                      className="min-h-11 min-w-11 rounded-lg text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50 disabled:opacity-40"
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                      aria-label={`Bỏ "${row.nameVi || "lựa chọn"}"`}
                      className="min-h-11 rounded-lg px-3 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                    >
                      Bỏ
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={() => setRows((current) => [...current, { key: newKey(), id: "", nameVi: "", nameEn: "", price: "", isAvailable: true }])}
          disabled={rows.length >= 30}
          className={`${secondaryButtonClass} text-sm`}
        >
          + Thêm lựa chọn
        </button>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 bg-white p-3 has-checked:border-red-200 has-checked:bg-red-50/40">
        <input
          type="checkbox"
          name="isActive"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="mt-0.5 h-5 w-5 accent-red-700"
        />
        <span>
          <span className="block text-sm font-medium text-stone-800">Đang dùng</span>
          <span className="block text-xs text-stone-500">Bỏ chọn để tạm không hỏi khách nhóm này (giữ lại để bật sau).</span>
        </span>
      </label>

      <FormActions>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm nhóm"}
        </button>
        <Link href="/admin/menu/options" className={secondaryButtonClass}>
          Huỷ
        </Link>
      </FormActions>
    </form>
  );
}
