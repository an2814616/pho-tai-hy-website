"use client";

import { useActionState, type ReactNode } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, TextAreaField, TextField, FormActions } from "../FormFields";
import { ImagePicker, type ImageOption } from "../menu/ImagePicker";
import { MAX_HERO_SLIDES } from "@/lib/media";
import { PAGE_BANNER_LABELS, PAGE_BANNER_PAGES, pageBannerField } from "@/lib/page-banners";
import { HeroSlidesPicker } from "./HeroSlidesPicker";
import { Panel } from "../Panel";

export type SiteSettingFormValues = Record<string, string>;

/**
 * Một nhóm ô trong form – khung mở / thu gọn (bước 48). `open`: mở sẵn (nhóm đầu, hoặc nhóm có ô báo lỗi sau khi lưu).
 */
function Section({ title, description, open = false, children }: { title: string; description?: string; open?: boolean; children: ReactNode }) {
  return (
    <Panel title={title} description={description} defaultOpen={open}>
      {children}
    </Panel>
  );
}

/** Trang chủ & giới thiệu: đầu trang chủ, trang Giới thiệu, ảnh đầu các trang, mạng xã hội, SEO (chỉ nhóm đầu mở sẵn). */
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
  const has = (...keys: string[]) => keys.some((key) => Boolean(errors[key]));
  const formKey = state.values ? JSON.stringify(state.values) : `initial-${JSON.stringify(initial)}`;

  return (
    <form key={formKey} action={formAction} className="max-w-3xl space-y-4" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />

      <Section title="Đầu trang chủ" description="Tiêu đề, đoạn giới thiệu và ảnh lớn – điều khách thấy đầu tiên khi mở web." open>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="heroTitleVi" label="Tiêu đề *" defaultValue={values.heroTitleVi} maxLength={120} error={errors.heroTitleVi} />
          <TextField name="heroTitleEn" label="Tiêu đề (tiếng Anh)" defaultValue={values.heroTitleEn} maxLength={120} error={errors.heroTitleEn} />
          <TextAreaField name="heroTextVi" label="Đoạn giới thiệu ngắn *" rows={3} defaultValue={values.heroTextVi} maxLength={400} error={errors.heroTextVi} />
          <TextAreaField name="heroTextEn" label="Đoạn giới thiệu (tiếng Anh)" rows={3} defaultValue={values.heroTextEn} maxLength={400} error={errors.heroTextEn} />
        </div>
        <ImagePicker
          name="heroImageId"
          legend="Ảnh lớn trang chủ – trang chủ chỉ dùng ảnh này; cũng là ảnh khi chia sẻ link (nên chọn ảnh tô phở ngang, rõ nét)"
          images={images}
          defaultValue={values.heroImageId ?? ""}
          error={errors.heroImageId}
        />
      </Section>

      <Section
        title="Không gian quán"
        description="Dãy ảnh tự chạy trên trang chủ, ngay dưới “Món nên thử”."
        open={has("heroSlideIds", "heroSlideCaptions")}
      >
        <HeroSlidesPicker
          images={images}
          defaultValue={values.heroSlideIds ?? ""}
          defaultCaptions={values.heroSlideCaptions ?? ""}
          max={MAX_HERO_SLIDES}
          error={errors.heroSlideIds}
        />
      </Section>

      <Section
        title="Trang Giới thiệu"
        description="Câu chuyện của quán, năm thành lập và ảnh. Cách đoạn bằng một dòng trống."
        open={has("storyTitleVi", "storyTitleEn", "storyVi", "storyEn", "establishedYear", "storyImageId")}
      >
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
        open={PAGE_BANNER_PAGES.some((page) => has(pageBannerField(page)))}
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

      <Section
        title="Mạng xã hội & Google"
        description="Để trống mục nào thì mục đó không hiện trên website."
        open={has("facebookUrl", "instagramUrl", "tiktokUrl", "googleReviewUrl")}
      >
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
          hint="Lấy trong Google Business Profile → “Nhận thêm đánh giá”. Có link thì phần Ghé quán trên trang chủ hiện nút “Đánh giá quán trên Google”."
          error={errors.googleReviewUrl}
        />
      </Section>

      <Section
        title="Mô tả khi chia sẻ / tìm kiếm"
        description="Dòng mô tả hiện dưới tên quán trên Google và khi gửi link qua Zalo, Facebook. Tối đa 160 ký tự."
        open={has("seoDescriptionVi", "seoDescriptionEn")}
      >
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
