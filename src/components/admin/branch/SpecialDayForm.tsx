"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { CheckboxField, FormMessage, primaryButtonClass, TextField } from "../FormFields";

/** Thêm ngày nghỉ lễ / ngày đổi giờ. */
export function SpecialDayForm({
  action,
  minDate,
  maxDate,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  minDate: string;
  maxDate: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const errors = state.fieldErrors ?? {};
  const str = (key: string) => String(values[key] ?? "");
  // Lỗi → dựng lại form với giá trị vừa nhập; thành công → React tự reset form về trống.
  const formKey = state.status === "error" ? JSON.stringify(state.values) : "fresh";

  return (
    <form key={formKey} action={formAction} className="space-y-4 rounded-xl border border-stone-200 bg-white p-4" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          name="date"
          label="Ngày *"
          type="date"
          min={minDate}
          max={maxDate}
          defaultValue={str("date")}
          error={errors.date}
        />
        <TextField name="opens" label="Giờ mở" type="time" defaultValue={str("opens")} error={errors.opens} />
        <TextField name="closes" label="Giờ đóng" type="time" defaultValue={str("closes")} error={errors.closes} />
      </div>
      <CheckboxField
        name="isClosed"
        label="Nghỉ cả ngày"
        description="Bỏ chọn nếu hôm đó vẫn mở nhưng đổi giờ (nhập giờ mở/đóng ở trên)."
        defaultChecked={state.status === "error" ? values.isClosed === true : true}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="noteVi"
          label="Ghi chú"
          defaultValue={str("noteVi")}
          maxLength={200}
          placeholder="vd. Nghỉ Tết Nguyên đán"
          error={errors.noteVi}
        />
        <TextField
          name="noteEn"
          label="Ghi chú (tiếng Anh)"
          defaultValue={str("noteEn")}
          maxLength={200}
          placeholder="e.g. Lunar New Year holiday"
          error={errors.noteEn}
        />
      </div>
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Đang thêm…" : "Thêm ngày"}
      </button>
    </form>
  );
}
