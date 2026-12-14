"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { ui } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { FormActions, FormMessage, primaryButtonClass, secondaryButtonClass, TextField } from "../FormFields";
import { ImagePicker, type ImageOption } from "../menu/ImagePicker";
import { Panel } from "../Panel";

export type BehindMomentDraft = {
  timeVi: string;
  timeEn: string;
  titleVi: string;
  titleEn: string;
  textVi: string;
  textEn: string;
  imageId: string;
};

type Keyed = BehindMomentDraft & { key: number };

const EMPTY: BehindMomentDraft = { timeVi: "", timeEn: "", titleVi: "", titleEn: "", textVi: "", textEn: "", imageId: "" };

const inputClass =
  "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-xs focus:border-red-700 focus:outline-none focus:ring-3 focus:ring-red-700/15";
const smallButton =
  "inline-flex min-h-10 items-center rounded-lg bg-white px-3 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50 disabled:opacity-40";

/**
 * CMS "Đằng sau mỗi tô phở" (bước 47): danh sách khoảnh khắc (mốc giờ, tiêu đề, đoạn kể, ảnh tuỳ chọn) – mỗi khoảnh khắc
 * một khung thu gọn được. Danh sách gửi lên trong ô ẩn JSON, server kiểm tra lại bằng Zod.
 */
export function BehindEditor({
  action,
  initial,
  images,
  max,
  suggested,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: { behindTitleVi: string; behindTitleEn: string; moments: BehindMomentDraft[] };
  images: ImageOption[];
  max: number;
  suggested: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  const values = { ...initial, ...(state.values as Record<string, string> | undefined) };
  const [moments, setMoments] = useState<Keyed[]>(() =>
    (restore(state.values?.moments) ?? initial.moments).map((m, i) => ({ ...m, key: i })),
  );
  const nextKey = useRef(moments.length);
  // Khung nào mở sẵn: chỉ quyết định lúc khung xuất hiện (không đổi theo chữ đang gõ – tránh khung tự gập khi gõ tiêu đề).
  const [openKeys] = useState(() => new Set(moments.filter((m) => !m.titleVi).map((m) => m.key)));
  const imageById = new Map(images.map((image) => [image.id, image]));

  function update(index: number, patch: Partial<BehindMomentDraft>) {
    setMoments((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= moments.length) return;
    setMoments((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const payload = JSON.stringify(
    moments.map((m) => ({
      timeVi: m.timeVi,
      timeEn: m.timeEn,
      titleVi: m.titleVi,
      titleEn: m.titleEn,
      textVi: m.textVi,
      textEn: m.textEn,
      imageId: m.imageId,
    })),
  );

  return (
    <form action={formAction} className="max-w-3xl space-y-5" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      {suggested && state.status === "idle" && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          Đây là <strong>bản nháp gợi ý</strong> 4 khoảnh khắc – chưa được lưu. Anh sửa mốc giờ, câu chữ cho đúng với quán, thêm ảnh
          khi có (chưa có ảnh thì trang chủ hiện hoạ tiết) rồi bấm <strong>Lưu</strong>.
        </p>
      )}
      <input type="hidden" name="moments" value={payload} />

      <Panel title="Tiêu đề phần" description="Để trống thì trang chủ dùng chữ mặc định.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="behindTitleVi" label="Tiêu đề" placeholder={ui.vi.behindTitle} defaultValue={values.behindTitleVi} maxLength={80} error={errors.behindTitleVi} />
          <TextField name="behindTitleEn" label="Tiêu đề (tiếng Anh)" placeholder={ui.en.behindTitle} defaultValue={values.behindTitleEn} maxLength={80} error={errors.behindTitleEn} />
        </div>
      </Panel>

      {moments.map((moment, index) => {
        const image = moment.imageId ? imageById.get(moment.imageId) : undefined;
        return (
          <Panel
            key={moment.key}
            title={`${index + 1}. ${moment.titleVi || "Khoảnh khắc mới"}`}
            description={[moment.timeVi, image ? "có ảnh" : "chưa có ảnh"].filter(Boolean).join(" · ")}
            badge={!moment.titleVi || !moment.textVi ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Thiếu chữ</span> : undefined}
            defaultOpen={openKeys.has(moment.key)}
          >
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={smallButton}>
                ↑ Lên
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === moments.length - 1} className={smallButton}>
                ↓ Xuống
              </button>
              <button type="button" onClick={() => setMoments((prev) => prev.filter((_, i) => i !== index))} className={`${smallButton} text-red-700`}>
                Xoá khoảnh khắc
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Mốc giờ / nhãn ngắn" hint="vd. 4:00 sáng, Rạng sáng – để trống thì không hiện">
                <input className={inputClass} value={moment.timeVi} maxLength={24} onChange={(e) => update(index, { timeVi: e.target.value })} />
              </Field>
              <Field label="Mốc giờ (tiếng Anh)">
                <input className={inputClass} value={moment.timeEn} maxLength={24} onChange={(e) => update(index, { timeEn: e.target.value })} />
              </Field>
              <Field label="Tiêu đề *">
                <input className={inputClass} value={moment.titleVi} maxLength={80} onChange={(e) => update(index, { titleVi: e.target.value })} />
              </Field>
              <Field label="Tiêu đề (tiếng Anh)">
                <input className={inputClass} value={moment.titleEn} maxLength={80} onChange={(e) => update(index, { titleEn: e.target.value })} />
              </Field>
              <Field label="Đoạn kể *" hint={`${moment.textVi.length}/400`}>
                <textarea rows={3} className={inputClass} value={moment.textVi} maxLength={400} onChange={(e) => update(index, { textVi: e.target.value })} />
              </Field>
              <Field label="Đoạn kể (tiếng Anh)">
                <textarea rows={3} className={inputClass} value={moment.textEn} maxLength={400} onChange={(e) => update(index, { textEn: e.target.value })} />
              </Field>
            </div>
            <div className="flex items-start gap-3">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn
                <img src={mediaUrl(image.storageKey, image.widths[0])} alt="" className="aspect-[4/3] w-28 rounded-lg object-cover ring-1 ring-stone-200" />
              ) : (
                <span className="flex aspect-[4/3] w-28 items-center justify-center rounded-lg bg-stone-100 text-center text-xs text-stone-500">
                  Chưa có ảnh
                </span>
              )}
              <details className="min-w-0 flex-1">
                <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-red-700">
                  {image ? "Đổi ảnh" : "Chọn ảnh"}
                </summary>
                <div className="mt-2" onChange={(event) => update(index, { imageId: (event.target as HTMLInputElement).value })}>
                  <ImagePicker name={`moment-image-${moment.key}`} legend="Ảnh khoảnh khắc" images={images} defaultValue={moment.imageId} emptyLabel="Không ảnh (hoạ tiết)" />
                </div>
              </details>
            </div>
          </Panel>
        );
      })}

      {moments.length < max && (
        <button type="button" onClick={() => {
            const key = nextKey.current++;
            openKeys.add(key);
            setMoments((prev) => [...prev, { ...EMPTY, key }]);
          }} className={secondaryButtonClass}>
          + Thêm khoảnh khắc ({moments.length}/{max})
        </button>
      )}

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
        <a href="/#behind-title" target="_blank" rel="noreferrer" className={secondaryButtonClass}>
          Xem trang chủ ↗
        </a>
      </FormActions>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

function restore(raw: unknown): BehindMomentDraft[] | null {
  if (typeof raw !== "string") return null;
  try {
    const list = JSON.parse(raw) as BehindMomentDraft[];
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}
