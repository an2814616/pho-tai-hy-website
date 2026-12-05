"use client";

import Link from "next/link";
import { useState } from "react";
import { HERO_CAPTION_MAX, mediaUrl } from "@/lib/media";
import type { ImageOption } from "../menu/ImagePicker";

const thumb = (image: ImageOption) => mediaUrl(image.storageKey, Math.min(...image.widths));

const iconButton =
  "flex h-11 w-11 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-30";

type Captions = Record<string, { vi: string; en: string }>;

function parseCaptions(value: string): Captions {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Captions) : {};
  } catch {
    return {};
  }
}

const captionInput =
  "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-200";

/**
 * Ảnh khuôn viên thêm cho chuỗi ảnh trang chủ (sau ảnh lớn). Chọn từ thư viện, ▲▼ xếp thứ tự, ✕ bỏ, mỗi ảnh có ô
 * chú thích (chữ hiện đè lên ảnh, vd. "Ô tô đậu thoải mái"). Gửi lên bằng ô ẩn `heroSlideIds` = "id1,id2,…" và
 * `heroSlideCaptions` = JSON `{ id: { vi, en } }` (kiểm tra lại bằng Zod ở Server Action).
 */
export function HeroSlidesPicker({
  images,
  defaultValue,
  defaultCaptions,
  max,
  error,
}: {
  images: ImageOption[];
  defaultValue: string;
  defaultCaptions: string;
  max: number;
  error?: string;
}) {
  const byId = new Map(images.map((image) => [image.id, image]));
  const [ids, setIds] = useState(() => defaultValue.split(",").filter((id) => byId.has(id)));
  const [captions, setCaptions] = useState(() => parseCaptions(defaultCaptions));
  const setCaption = (id: string, lang: "vi" | "en", value: string) =>
    setCaptions((current) => ({ ...current, [id]: { ...(current[id] ?? { vi: "", en: "" }), [lang]: value } }));
  const available = images.filter((image) => !ids.includes(image.id));
  const full = ids.length >= max;

  const move = (index: number, delta: number) =>
    setIds((current) => {
      const next = [...current];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-stone-800">Ảnh khuôn viên thêm (chuỗi ảnh trang chủ)</legend>
      <p className="mb-2 text-sm text-stone-600">
        Hiện sau ảnh lớn, tự chuyển mỗi 5 giây; khách vuốt hoặc bấm ‹ › để xem. Tối đa {max} ảnh. Để trống = chỉ hiện ảnh lớn.
        Ô chú thích: chữ hiện trên ảnh, ví dụ “Ô tô đậu thoải mái” (để trống = không hiện chữ).
      </p>
      <input type="hidden" name="heroSlideIds" value={ids.join(",")} />
      <input
        type="hidden"
        name="heroSlideCaptions"
        value={JSON.stringify(Object.fromEntries(ids.map((id) => [id, captions[id] ?? { vi: "", en: "" }])))}
      />
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {ids.length > 0 && (
        <ol className="mb-3 space-y-2">
          {ids.map((id, index) => {
            const image = byId.get(id)!;
            return (
              <li key={id} className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 text-center text-sm font-semibold text-stone-500">{index + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn */}
                  <img src={thumb(image)} alt="" className="h-12 w-16 shrink-0 rounded object-cover" />
                  <span className="min-w-0 flex-1 truncate text-sm text-stone-700">{image.altVi || image.originalName}</span>
                  <button type="button" className={iconButton} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Đưa ảnh ${index + 1} lên`}>
                    ▲
                  </button>
                  <button type="button" className={iconButton} disabled={index === ids.length - 1} onClick={() => move(index, 1)} aria-label={`Đưa ảnh ${index + 1} xuống`}>
                    ▼
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} text-red-700`}
                    onClick={() => setIds((current) => current.filter((other) => other !== id))}
                    aria-label={`Bỏ ảnh ${index + 1} khỏi chuỗi`}
                  >
                    ✕
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    className={captionInput}
                    value={captions[id]?.vi ?? ""}
                    onChange={(event) => setCaption(id, "vi", event.target.value)}
                    maxLength={HERO_CAPTION_MAX}
                    placeholder="Chú thích, vd. Ô tô đậu thoải mái"
                    aria-label={`Chú thích ảnh ${index + 1}`}
                  />
                  <input
                    type="text"
                    className={captionInput}
                    value={captions[id]?.en ?? ""}
                    onChange={(event) => setCaption(id, "en", event.target.value)}
                    maxLength={HERO_CAPTION_MAX}
                    placeholder="Tiếng Anh (không bắt buộc), vd. Easy car parking"
                    aria-label={`Chú thích tiếng Anh ảnh ${index + 1}`}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {images.length === 0 ? (
        <p className="text-sm text-stone-500">
          Thư viện chưa có ảnh.{" "}
          <Link href="/admin/media" className="font-medium text-red-700 underline">
            Tải ảnh lên
          </Link>{" "}
          rồi quay lại chọn.
        </p>
      ) : full ? (
        <p className="text-sm text-stone-500">Đã đủ {max} ảnh. Bỏ bớt một ảnh để chọn ảnh khác.</p>
      ) : (
        <details className="rounded-lg border border-stone-200" open={ids.length === 0}>
          <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-medium text-red-700">
            + Thêm ảnh từ thư viện ({available.length})
          </summary>
          <div className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto p-2 sm:grid-cols-4 md:grid-cols-6">
            {available.map((image) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setIds((current) => (current.length < max ? [...current, image.id] : current))}
                className="relative aspect-[4/3] overflow-hidden rounded-lg bg-stone-100 hover:ring-2 hover:ring-red-700 focus-visible:ring-2 focus-visible:ring-red-300"
                aria-label={`Thêm ảnh ${image.altVi || image.originalName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn */}
                <img src={thumb(image)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </details>
      )}
    </fieldset>
  );
}
