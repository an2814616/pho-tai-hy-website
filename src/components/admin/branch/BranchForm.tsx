"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { DAY_NAMES, WEEK_ORDER } from "@/lib/hours";
import { FormMessage, primaryButtonClass, TextAreaField, TextField, FormActions } from "../FormFields";

export type BranchFormValues = Record<string, string | boolean>;

const timeInputClass =
  "rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-base focus:border-red-700 focus:outline-none disabled:bg-stone-100 disabled:text-stone-400";

/** Thông tin quán + giờ mở cửa từng thứ. `initial` dùng tên ô giống form (closed_<d>, opens_<d>, closes_<d>). */
export function BranchForm({
  action,
  initial,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: BranchFormValues;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { ...initial, ...state.values };
  const errors = state.fieldErrors ?? {};
  const formKey = state.values ? JSON.stringify(state.values) : `initial-${JSON.stringify(initial)}`;
  const str = (key: string) => String(values[key] ?? "");

  return (
    <form key={formKey} action={formAction} className="max-w-3xl space-y-6" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Thông tin quán</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Tên quán *" defaultValue={str("name")} maxLength={100} error={errors.name} />
          <TextField
            name="phone"
            label="Số điện thoại *"
            type="tel"
            defaultValue={str("phone")}
            maxLength={20}
            hint="Dùng cho nút Gọi."
            error={errors.phone}
          />
        </div>
        <TextField name="address" label="Địa chỉ *" defaultValue={str("address")} maxLength={300} error={errors.address} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            name="zaloPhone"
            label="Số Zalo"
            type="tel"
            defaultValue={str("zaloPhone")}
            maxLength={20}
            hint="Để trống nếu Zalo dùng chung số điện thoại."
            error={errors.zaloPhone}
          />
          <TextField
            name="googleMapsUrl"
            label="Link Google Maps"
            type="url"
            defaultValue={str("googleMapsUrl")}
            maxLength={500}
            placeholder="https://maps.app.goo.gl/…"
            hint="Mở Google Maps → Chia sẻ → Sao chép đường liên kết. Để trống thì tìm theo địa chỉ."
            error={errors.googleMapsUrl}
          />
          <TextField
            name="coordinates"
            label="Toạ độ quán (để tính phí giao)"
            defaultValue={str("coordinates")}
            maxLength={60}
            inputMode="decimal"
            placeholder="10.0341, 105.7880"
            hint="Google Maps trên máy tính: chuột phải đúng cửa quán → bấm dòng số đầu tiên để chép → dán vào đây. Để trống = chưa nhận giao tận nơi."
            error={errors.coordinates}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-lg font-semibold text-stone-900">Giờ mở cửa hằng tuần</legend>
        <p className="mb-3 text-sm text-stone-600">
          Giờ đóng nhỏ hơn giờ mở nghĩa là đóng sau nửa đêm (vd. 18:00 – 02:00).
        </p>
        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
          {WEEK_ORDER.map((d) => (
            <DayRow
              key={d}
              day={d}
              closed={values[`closed_${d}`] === true}
              opens={str(`opens_${d}`)}
              closes={str(`closes_${d}`)}
              error={errors[`hours_${d}`]}
            />
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <TextAreaField
          name="hoursNoteVi"
          label="Ghi chú giờ mở cửa"
          rows={2}
          defaultValue={str("hoursNoteVi")}
          maxLength={300}
          placeholder="vd. Bếp nhận món cuối lúc 21:30"
          error={errors.hoursNoteVi}
        />
        <TextAreaField
          name="hoursNoteEn"
          label="Ghi chú giờ mở cửa (tiếng Anh)"
          rows={2}
          defaultValue={str("hoursNoteEn")}
          maxLength={300}
          error={errors.hoursNoteEn}
        />
      </div>

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </FormActions>
    </form>
  );
}

function DayRow({
  day,
  closed: initialClosed,
  opens,
  closes,
  error,
}: {
  day: number;
  closed: boolean;
  opens: string;
  closes: string;
  error?: string;
}) {
  const name = DAY_NAMES.vi[day];
  return (
    <div className="px-3 py-2.5" aria-invalid={error ? true : undefined}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="w-20 font-medium text-stone-800">{name}</span>
        <label className="flex items-center gap-1.5 text-sm text-stone-700">
          <input
            type="checkbox"
            name={`closed_${day}`}
            defaultChecked={initialClosed}
            className="h-5 w-5 accent-red-700"
          />
          Nghỉ
        </label>
        <span className="flex items-center gap-2">
          <input
            type="time"
            name={`opens_${day}`}
            defaultValue={opens}
            aria-label={`${name} – giờ mở`}
            className={timeInputClass}
          />
          <span aria-hidden="true">–</span>
          <input
            type="time"
            name={`closes_${day}`}
            defaultValue={closes}
            aria-label={`${name} – giờ đóng`}
            className={timeInputClass}
          />
        </span>
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
