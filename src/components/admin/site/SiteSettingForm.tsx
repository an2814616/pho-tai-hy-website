"use client";

import { useActionState, type ReactNode } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, TextAreaField, TextField, FormActions } from "../FormFields";
import { ImagePicker, type ImageOption } from "../menu/ImagePicker";
import { MAX_HERO_SLIDES } from "@/lib/media";
import { PAGE_BANNER_LABELS, PAGE_BANNER_PAGES, pageBannerField } from "@/lib/page-banners";
import { HeroSlidesPicker } from "./HeroSlidesPicker";

export type SiteSettingFormValues = Record<string, string>;

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 md:p-5">
      <legend className="px-1 text-lg font-semibold text-stone-900">{title}</legend>
      {description && <p className="-mt-2 text-sm text-stone-600">{description}</p>}
      {children}
    </fieldset>
  );
}

/** Nội dung website: trang chủ, câu chuyện (trang Giới thiệu), mạng xã hội, SEO. */
export function SiteSettingForm({
  action,
  initial,
  images,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: SiteSettingFormValues;
  images: ImageOption[];
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { ...initial, ...state.values } as SiteSettingFormValues;
  const errors = state.fieldErrors ?? {};
  const formKey = state.values ? JSON.stringify(state.values) : `initial-${JSON.stringify(initial)}`;

  return (
    <form key={formKey} action={formAction} className="max-w-3xl space-y-6" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />

      <Section title="Trang chủ" description="Phần đầu trang chủ – điều khách thấy đầu tiên.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="heroTitleVi" label="Tiêu đề *" defaultValue={values.heroTitleVi} maxLength={120} error={errors.heroTitleVi} />
          <TextField name="heroTitleEn" label="Tiêu đề (tiếng Anh)" defaultValue={values.heroTitleEn} maxLength={120} error={errors.heroTitleEn} />
          <TextAreaField name="heroTextVi" label="Đoạn giới thiệu ngắn *" rows={3} defaultValue={values.heroTextVi} maxLength={400} error={errors.heroTextVi} />
          <TextAreaField name="heroTextEn" label="Đoạn giới thiệu (tiếng Anh)" rows={3} defaultValue={values.heroTextEn} maxLength={400} error={errors.heroTextEn} />
        </div>
        <ImagePicker
          name="heroImageId"
          legend="Ảnh lớn trang chủ – ảnh đầu tiên khách thấy, cũng là ảnh khi chia sẻ link (nên dùng ảnh ngang, rõ nét)"
          images={images}
          defaultValue={values.heroImageId ?? ""}
          error={errors.heroImageId}
        />
        <HeroSlidesPicker
          images={images}
          defaultValue={values.heroSlideIds ?? ""}
          defaultCaptions={values.heroSlideCaptions ?? ""}
          max={MAX_HERO_SLIDES}
          error={errors.heroSlideIds}
        />
      </Section>

      <Section title="Câu chuyện của quán" description="Hiện ở trang Giới thiệu và tóm tắt trên trang chủ. Cách đoạn bằng một dòng trống.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="storyTitleVi" label="Tiêu đề *" defaultValue={values.storyTitleVi} maxLength={120} error={errors.storyTitleVi} />
          <TextField name="storyTitleEn" label="Tiêu đề (tiếng Anh)" defaultValue={values.storyTitleEn} maxLength={120} error={errors.storyTitleEn} />
          <TextAreaField name="storyVi" label="Nội dung *" rows={10} defaultValue={values.storyVi} maxLength={5000} error={errors.storyVi} />
          <TextAreaField name="storyEn" label="Nội dung (tiếng Anh)" rows={10} defaultValue={values.storyEn} maxLength={5000} error={errors.storyEn} />
        </div>
        <TextField
          name="establishedYear"
          label="Năm thành lập"
          inputMode="numeric"
          defaultValue={values.establishedYear}
          maxLength={4}
          hint="Để trống nếu không muốn hiện."
          error={errors.establishedYear}
        />
        <ImagePicker
          name="storyImageId"
          legend="Ảnh câu chuyện (bếp, nồi nước dùng, chủ quán…)"
          images={images}
          defaultValue={values.storyImageId ?? ""}
          error={errors.storyImageId}
        />
      </Section>

      <Section
        title="Ảnh đầu trang"
        description="Ảnh nền phía sau tiêu đề ở đầu từng trang. Nên chọn ảnh ngang, ít chữ (tô phở chụp từ trên xuống, bàn ăn, bếp…) để tiêu đề dễ đọc. Để “Dùng ảnh trang chủ” thì trang đó dùng ảnh lớn trang chủ."
      >
        {PAGE_BANNER_PAGES.map((page) => {
          const field = pageBannerField(page);
          return (
            <ImagePicker
              key={page}
              name={field}
              legend={`Trang ${PAGE_BANNER_LABELS[page]}`}
              emptyLabel="Dùng ảnh trang chủ"
              images={images}
              defaultValue={values[field] ?? ""}
              error={errors[field]}
            />
          );
        })}
      </Section>

      <Section title="Mạng xã hội & Google" description="Để trống mục nào thì mục đó không hiện trên website.">
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="facebookUrl" label="Facebook" type="url" defaultValue={values.facebookUrl} placeholder="https://facebook.com/…" error={errors.facebookUrl} />
          <TextField name="instagramUrl" label="Instagram" type="url" defaultValue={values.instagramUrl} placeholder="https://instagram.com/…" error={errors.instagramUrl} />
          <TextField name="tiktokUrl" label="TikTok" type="url" defaultValue={values.tiktokUrl} placeholder="https://tiktok.com/@…" error={errors.tiktokUrl} />
        </div>
        <TextField
          name="googleReviewUrl"
          label="Link viết đánh giá Google"
          type="url"
          defaultValue={values.googleReviewUrl}
          placeholder="https://g.page/r/…/review"
          hint="Lấy trong Google Business Profile → “Nhận thêm đánh giá”. Có link thì trang chủ hiện nút “Đánh giá quán trên Google”."
          error={errors.googleReviewUrl}
        />
      </Section>

      <Section title="Mô tả khi chia sẻ / tìm kiếm" description="Dòng mô tả hiện dưới tên quán trên Google và khi gửi link qua Zalo, Facebook. Tối đa 160 ký tự.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextAreaField name="seoDescriptionVi" label="Mô tả" rows={3} defaultValue={values.seoDescriptionVi} maxLength={160} error={errors.seoDescriptionVi} />
          <TextAreaField name="seoDescriptionEn" label="Mô tả (tiếng Anh)" rows={3} defaultValue={values.seoDescriptionEn} maxLength={160} error={errors.seoDescriptionEn} />
        </div>
      </Section>

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </FormActions>
    </form>
  );
}
