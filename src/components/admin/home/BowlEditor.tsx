"use client";

import { useActionState, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { BowlGame } from "@/components/public/home/BowlGame";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { formatPrice, ui } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { FormActions, FormMessage, primaryButtonClass, secondaryButtonClass, TextAreaField, TextField } from "../FormFields";
import { ImagePicker, type ImageOption } from "../menu/ImagePicker";
import { Panel } from "../Panel";

export type BowlPartDraft = {
  x: number;
  y: number;
  nameVi: string;
  nameEn: string;
  factVi: string;
  factEn: string;
  menuItemId: string;
};

export type BowlEditorInitial = {
  bowlImageId: string;
  bowlTitleVi: string;
  bowlTitleEn: string;
  bowlIntroVi: string;
  bowlIntroEn: string;
  bowlItemId: string;
  parts: BowlPartDraft[];
};

export type MenuItemChoice = { id: string; label: string; nameVi: string; price: number; priceMax: number | null; hidden: boolean };

type Keyed = BowlPartDraft & { key: number };

const inputClass =
  "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-xs focus:border-red-700 focus:outline-none focus:ring-3 focus:ring-red-700/15";

const round = (value: number) => Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;

/**
 * CMS "Giải phẫu tô phở" (bước 47): chọn ảnh, chạm lên ảnh để thêm điểm, kéo để dời, sửa chữ từng điểm, gắn món;
 * xem thử bằng chính trò chơi khách thấy. Danh sách điểm gửi lên trong một ô ẩn JSON (kiểm tra lại bằng Zod ở server).
 */
export function BowlEditor({
  action,
  initial,
  images,
  items,
  maxParts,
  suggested,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: BowlEditorInitial;
  images: ImageOption[];
  items: MenuItemChoice[];
  maxParts: number;
  /** Nội dung gợi ý chưa lưu (lần đầu mở trang) → hiện lời nhắc kiểm tra rồi Lưu */
  suggested: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  const restored = restoreParts(state.values?.parts);
  const [imageId, setImageId] = useState(initial.bowlImageId);
  const [parts, setParts] = useState<Keyed[]>(() => (restored ?? initial.parts).map((p, i) => ({ ...p, key: i })));
  const [selected, setSelected] = useState<number | null>(parts.length ? 0 : null);
  const [itemId, setItemId] = useState(initial.bowlItemId);
  const nextKey = useRef(parts.length);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ index: number; moved: boolean } | null>(null);

  const image = images.find((img) => img.id === imageId) ?? null;
  const ratio = image?.width && image.height ? image.width / image.height : 16 / 9;
  const current = selected === null ? null : parts[selected];
  const values = { ...initial, ...(state.values as Record<string, string> | undefined) };

  function update(index: number, patch: Partial<BowlPartDraft>) {
    setParts((prev) => prev.map((part, i) => (i === index ? { ...part, ...patch } : part)));
  }

  function pointFrom(event: PointerEvent): { x: number; y: number } | null {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return { x: round(((event.clientX - rect.left) / rect.width) * 100), y: round(((event.clientY - rect.top) / rect.height) * 100) };
  }

  function addAt(event: PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return; // chạm vào chấm → để chấm xử lý
    if (parts.length >= maxParts) return;
    const point = pointFrom(event);
    if (!point) return;
    const part: Keyed = { ...point, nameVi: "", nameEn: "", factVi: "", factEn: "", menuItemId: "", key: nextKey.current++ };
    setParts((prev) => [...prev, part]);
    setSelected(parts.length);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { index, moved: false };
    setSelected(index);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const point = pointFrom(event);
    if (!point) return;
    drag.current.moved = true;
    update(drag.current.index, point);
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.shiftKey ? 2 : 0.5;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = delta[event.key];
    if (!d) return;
    event.preventDefault();
    const part = parts[index];
    update(index, { x: round(part.x + d[0]), y: round(part.y + d[1]) });
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= parts.length) return;
    setParts((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setSelected(target);
  }

  function remove(index: number) {
    setParts((prev) => prev.filter((_, i) => i !== index));
    setSelected(parts.length > 1 ? Math.max(0, index - 1) : null);
  }

  const payload = JSON.stringify(
    parts.map((part) => ({ x: part.x, y: part.y, nameVi: part.nameVi, nameEn: part.nameEn, factVi: part.factVi, factEn: part.factEn, menuItemId: part.menuItemId })),
  );
  const itemById = new Map(items.map((item) => [item.id, item]));
  const finale = itemById.get(itemId);
  const t = ui.vi;

  // Khung điện thoại: trang chủ cắt ảnh thành hình vuông ở giữa.
  const phone = ratio >= 1 ? { left: (1 - 1 / ratio) * 50, top: 0, width: 100 / ratio, height: 100 } : { left: 0, top: (1 - ratio) * 50, width: 100, height: 100 * ratio };

  return (
    <form action={formAction} className="max-w-4xl space-y-5" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      {suggested && state.status === "idle" && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          Đây là <strong>bản gợi ý</strong> dựng sẵn từ ảnh Phở Thập Cẩm – vị trí và câu chữ chưa được lưu. Anh kiểm tra từng điểm
          (đặc biệt tên phần thịt), sửa nếu cần rồi bấm <strong>Lưu</strong> để hiện lên trang chủ.
        </p>
      )}
      <input type="hidden" name="parts" value={payload} />

      <Panel title="Ảnh tô phở" description="Nên dùng ảnh chụp thẳng từ trên xuống, tô nằm giữa ảnh, nền tối." defaultOpen={!imageId}>
        <div onChange={(event) => setImageId((event.target as HTMLInputElement).value)}>
          <ImagePicker name="bowlImageId" legend="Chọn ảnh" images={images} defaultValue={imageId} error={errors.bowlImageId} emptyLabel="Chưa chọn" />
        </div>
      </Panel>

      <Panel
        title={`Điểm chạm (${parts.length}/${maxParts})`}
        description="Chạm vào chỗ trống trên ảnh để thêm điểm · kéo chấm để dời · chọn chấm để sửa chữ. Khung nét đứt là phần ảnh khách thấy trên điện thoại."
        defaultOpen
      >
        {image ? (
          <div
            ref={stage}
            onPointerDown={addAt}
            className="relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-lg bg-stone-900"
            style={{ aspectRatio: `${ratio}` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn */}
            <img
              src={mediaUrl(image.storageKey, image.widths.includes(1600) ? 1600 : Math.max(...image.widths))}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute rounded-md border-2 border-dashed border-white/70"
              style={{ left: `${phone.left}%`, top: `${phone.top}%`, width: `${phone.width}%`, height: `${phone.height}%` }}
            />
            {parts.map((part, index) => (
              <button
                key={part.key}
                type="button"
                onPointerDown={(event) => startDrag(event, index)}
                onPointerMove={moveDrag}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
                onKeyDown={(event) => nudge(event, index)}
                onFocus={() => setSelected(index)}
                aria-label={`Điểm ${index + 1}: ${part.nameVi || "chưa đặt tên"} – dùng phím mũi tên để dời`}
                className={`absolute -ml-[22px] -mt-[22px] flex size-11 cursor-grab touch-none items-center justify-center active:cursor-grabbing`}
                style={{ left: `${part.x}%`, top: `${part.y}%` }}
              >
                <span
                  className={`flex size-7 items-center justify-center rounded-full text-sm font-bold shadow-lg ring-[3px] ${
                    selected === index ? "bg-red-700 text-white ring-white" : "bg-white text-red-800 ring-red-700"
                  }`}
                >
                  {index + 1}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-stone-100 p-4 text-sm text-stone-600">Chọn ảnh tô phở ở mục trên trước.</p>
        )}

        {parts.length > 0 && (
          <ol className="flex flex-wrap gap-2" aria-label="Các điểm">
            {parts.map((part, index) => (
              <li key={part.key}>
                <button
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-current={selected === index ? "true" : undefined}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium ring-1 ${
                    selected === index ? "bg-red-700 text-white ring-red-700" : "bg-white text-stone-800 ring-stone-300 hover:ring-stone-400"
                  }`}
                >
                  <span className="tabular-nums">{index + 1}.</span>
                  {part.nameVi || <em className="font-normal opacity-70">chưa đặt tên</em>}
                </button>
              </li>
            ))}
          </ol>
        )}

        {current && selected !== null && (
          <div key={current.key} className="space-y-4 rounded-xl border border-red-200 bg-red-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-stone-900">Điểm {selected + 1}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => move(selected, -1)} disabled={selected === 0} className={smallButton}>
                  ↑ Lên
                </button>
                <button type="button" onClick={() => move(selected, 1)} disabled={selected === parts.length - 1} className={smallButton}>
                  ↓ Xuống
                </button>
                <button type="button" onClick={() => remove(selected)} className={`${smallButton} text-red-700`}>
                  Xoá điểm
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Tên phần *" hint="vd. Tái, Gầu, Bánh phở">
                <input className={inputClass} value={current.nameVi} maxLength={40} onChange={(e) => update(selected, { nameVi: e.target.value })} />
              </Field>
              <Field label="Tên (tiếng Anh)">
                <input className={inputClass} value={current.nameEn} maxLength={40} onChange={(e) => update(selected, { nameEn: e.target.value })} />
              </Field>
              <Field label="Một câu giới thiệu *" hint={`${current.factVi.length}/220 – ngắn, có thông tin thật của quán`}>
                <textarea rows={3} className={inputClass} value={current.factVi} maxLength={220} onChange={(e) => update(selected, { factVi: e.target.value })} />
              </Field>
              <Field label="Câu giới thiệu (tiếng Anh)">
                <textarea rows={3} className={inputClass} value={current.factEn} maxLength={220} onChange={(e) => update(selected, { factEn: e.target.value })} />
              </Field>
            </div>
            <Field label="Món có phần này (khách bấm sang xem món)">
              <select className={inputClass} value={current.menuItemId} onChange={(e) => update(selected, { menuItemId: e.target.value })}>
                <option value="">— Không gắn món —</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
      </Panel>

      <Panel title="Chữ & màn kết" description="Để trống tiêu đề / lời dẫn thì trang chủ dùng chữ mặc định.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="bowlTitleVi" label="Tiêu đề" placeholder={t.bowlTitle} defaultValue={values.bowlTitleVi} maxLength={80} error={errors.bowlTitleVi} />
          <TextField name="bowlTitleEn" label="Tiêu đề (tiếng Anh)" placeholder={ui.en.bowlTitle} defaultValue={values.bowlTitleEn} maxLength={80} error={errors.bowlTitleEn} />
          <TextAreaField name="bowlIntroVi" label="Lời dẫn" rows={2} placeholder={t.bowlIntro} defaultValue={values.bowlIntroVi} maxLength={240} error={errors.bowlIntroVi} />
          <TextAreaField name="bowlIntroEn" label="Lời dẫn (tiếng Anh)" rows={2} placeholder={ui.en.bowlIntro} defaultValue={values.bowlIntroEn} maxLength={240} error={errors.bowlIntroEn} />
        </div>
        <Field label="Món mời ở màn kết (sau khi khách “chan nước dùng”)">
          <select name="bowlItemId" className={inputClass} value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">— Chỉ mời xem thực đơn —</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
      </Panel>

      <Panel title="Xem thử như khách" description="Bấm thử các chấm sáng. Bản xem thử khổ điện thoại, chưa cần lưu.">
        {image && parts.length >= 2 ? (
          <div className="mx-auto max-w-[390px] rounded-xl bg-[#2a211c] p-3">
            <BowlGame
              preview
              image={{
                src: mediaUrl(image.storageKey, image.widths.includes(800) ? 800 : Math.max(...image.widths)),
                width: image.width ?? 1600,
                height: image.height ?? 900,
                alt: "",
              }}
              sizes="390px"
              parts={parts.map((part) => {
                const item = itemById.get(part.menuItemId);
                return {
                  id: String(part.key),
                  x: part.x,
                  y: part.y,
                  name: part.nameVi || "…",
                  fact: part.factVi || "…",
                  item: item ? { href: "#", name: item.nameVi, price: formatPrice(item.price, "vi", item.priceMax), soldOut: false } : null,
                };
              })}
              finale={finale ? { href: "#", name: finale.nameVi, price: formatPrice(finale.price, "vi", finale.priceMax) } : null}
              menuHref="#"
              labels={{
                progress: t.bowlProgress,
                part: t.bowlPart,
                next: t.bowlNext,
                prev: t.bowlPrev,
                overview: t.bowlOverview,
                foundIn: t.bowlFoundIn,
                allFound: t.bowlAllFound,
                pour: t.bowlPour,
                readyTitle: t.bowlReadyTitle,
                readyText: t.bowlReadyText,
                viewDish: t.bowlViewDish,
                viewMenu: t.viewFullMenu,
                replay: t.bowlReplay,
                soldOut: t.soldOutToday,
                hint: t.bowlHint,
              }}
            />
          </div>
        ) : (
          <p className="text-sm text-stone-600">Cần ảnh và ít nhất 2 điểm. Dưới 2 điểm thì trang chủ chưa hiện phần này.</p>
        )}
      </Panel>

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
        <a href="/#bowl-title" target="_blank" rel="noreferrer" className={secondaryButtonClass}>
          Xem trang chủ ↗
        </a>
      </FormActions>
    </form>
  );
}

const smallButton =
  "inline-flex min-h-10 items-center rounded-lg bg-white px-3 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50 disabled:opacity-40";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-800">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

/** Lưu lỗi → server trả lại chuỗi JSON đã gửi: dựng lại danh sách để không mất phần đang sửa. */
function restoreParts(raw: unknown): BowlPartDraft[] | null {
  if (typeof raw !== "string") return null;
  try {
    const list = JSON.parse(raw) as BowlPartDraft[];
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}
