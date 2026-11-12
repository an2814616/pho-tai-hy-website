"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, secondaryButtonClass, TextAreaField, TextField } from "../FormFields";
import { ImagePicker, type ImageOption } from "../menu/ImagePicker";
import { SlugField } from "../SlugField";

export type PostFormValues = {
  id?: string;
  type: "NEWS" | "PROMOTION";
  titleVi: string;
  titleEn: string;
  slug: string;
  excerptVi: string;
  excerptEn: string;
  bodyVi: string;
  bodyEn: string;
  coverImageId: string;
  publishedAt: string;
  promoStartsOn: string;
  promoEndsOn: string;
  isPublished: boolean;
};

const BODY_HINT = "Văn bản thuần. Cách đoạn bằng một dòng trống. Không cần định dạng.";

/** Soạn bài viết / khuyến mãi. Hai nút: Lưu nháp (ẩn khỏi website) và Đăng (hiện hoặc hẹn giờ). */
export function PostForm({
  action,
  initial,
  images,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: PostFormValues;
  images: ImageOption[];
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { ...initial, ...state.values } as PostFormValues;
  const errors = state.fieldErrors ?? {};
  const [title, setTitle] = useState(values.titleVi);
  const [type, setType] = useState(values.type);
  const isEdit = Boolean(initial.id);
  const formKey = state.values ? JSON.stringify(state.values) : "initial";

  return (
    <form key={formKey} action={formAction} className="max-w-4xl space-y-6" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-800">Loại bài *</legend>
        <div className="flex flex-wrap gap-3">
          {(
            [
              ["NEWS", "Tin tức", "Tin của quán, món mới, thông báo."],
              ["PROMOTION", "Khuyến mãi", "Có ngày kết thúc; hết hạn tự ẩn."],
            ] as const
          ).map(([value, label, description]) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 bg-white p-3 has-[:checked]:border-red-700"
            >
              <input
                type="radio"
                name="type"
                value={value}
                defaultChecked={values.type === value}
                onChange={() => setType(value)}
                className="mt-0.5 h-5 w-5 accent-red-700"
              />
              <span>
                <span className="block text-sm font-medium text-stone-800">{label}</span>
                <span className="block text-xs text-stone-500">{description}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.type && <p className="mt-1 text-sm text-red-700">{errors.type}</p>}
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="titleVi"
          label="Tiêu đề *"
          defaultValue={values.titleVi}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={150}
          error={errors.titleVi}
        />
        <TextField name="titleEn" label="Tiêu đề (tiếng Anh)" defaultValue={values.titleEn} maxLength={150} hint="Để trống thì trang tiếng Anh dùng bản tiếng Việt." error={errors.titleEn} />
        <TextAreaField name="excerptVi" label="Tóm tắt *" rows={3} defaultValue={values.excerptVi} maxLength={300} hint="1–2 câu, hiện ở danh sách và khi chia sẻ link." error={errors.excerptVi} />
        <TextAreaField name="excerptEn" label="Tóm tắt (tiếng Anh)" rows={3} defaultValue={values.excerptEn} maxLength={300} error={errors.excerptEn} />
        <TextAreaField name="bodyVi" label="Nội dung *" rows={14} defaultValue={values.bodyVi} maxLength={20_000} hint={BODY_HINT} error={errors.bodyVi} />
        <TextAreaField name="bodyEn" label="Nội dung (tiếng Anh)" rows={14} defaultValue={values.bodyEn} maxLength={20_000} error={errors.bodyEn} />
      </div>

      {type === "PROMOTION" ? (
        <div className="grid gap-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4 md:grid-cols-2">
          <TextField name="promoStartsOn" label="Khuyến mãi từ ngày" type="date" defaultValue={values.promoStartsOn} hint="Để trống = bắt đầu ngay." error={errors.promoStartsOn} />
          <TextField name="promoEndsOn" label="Đến hết ngày *" type="date" defaultValue={values.promoEndsOn} hint="Qua ngày này bài tự ẩn khỏi danh sách." error={errors.promoEndsOn} />
        </div>
      ) : (
        <>
          <input type="hidden" name="promoStartsOn" value="" />
          <input type="hidden" name="promoEndsOn" value="" />
        </>
      )}

      <ImagePicker name="coverImageId" legend="Ảnh bìa" images={images} defaultValue={values.coverImageId ?? ""} error={errors.coverImageId} />

      <SlugField
        defaultValue={values.slug}
        savedSlug={isEdit && initial.isPublished ? initial.slug : undefined}
        nameVi={title}
        publicPrefix="/tin-tuc/"
        error={errors.slug}
      />

      <TextField
        name="publishedAt"
        label="Ngày giờ đăng (giờ Việt Nam)"
        type="datetime-local"
        defaultValue={values.publishedAt}
        hint="Để trống = đăng ngay khi bấm Đăng. Chọn thời điểm trong tương lai để hẹn giờ."
        error={errors.publishedAt}
      />

      <div className="flex flex-wrap gap-3 border-t border-stone-200 pt-5">
        <button type="submit" name="action" value="publish" disabled={pending} className={primaryButtonClass}>
          {pending ? "Đang lưu…" : initial.isPublished ? "Lưu & giữ trên website" : "Đăng"}
        </button>
        <button
          type="submit"
          name="action"
          value="draft"
          disabled={pending}
          className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 font-medium text-stone-800 hover:bg-stone-50 disabled:opacity-60"
        >
          {initial.isPublished ? "Gỡ xuống (chuyển về nháp)" : "Lưu nháp"}
        </button>
        <Link href="/admin/content" className={secondaryButtonClass}>
          Huỷ
        </Link>
      </div>
    </form>
  );
}
