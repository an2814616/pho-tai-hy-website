"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { CheckboxField, FormMessage, primaryButtonClass, TextAreaField } from "../FormFields";

export type OrderingSettingFormValues = {
  orderingEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryNoteVi: string;
  deliveryNoteEn: string;
};

/** Công tắc đặt hàng online (ADR 0002). Lỗi → giữ lại dữ liệu đã nhập (remount theo `values`). */
export function OrderingSettingForm({
  action,
  initial,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: OrderingSettingFormValues;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { ...initial, ...state.values } as OrderingSettingFormValues;
  const errors = state.fieldErrors ?? {};
  const formKey = JSON.stringify(state.values ?? initial) + state.status;

  return (
    <form key={formKey} action={formAction} className="max-w-3xl space-y-6" noValidate>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />

      <fieldset className="space-y-3">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Nhận đơn trên website</legend>
        <CheckboxField
          name="orderingEnabled"
          label="Nhận đặt món online"
          description="Bật: khách thấy nút “Thêm” trên thực đơn và gửi đơn được (chỉ trong giờ mở cửa). Tắt: ẩn toàn bộ giỏ hàng."
          defaultChecked={Boolean(values.orderingEnabled)}
        />
        <CheckboxField
          name="deliveryEnabled"
          label="Cho chọn giao tận nơi"
          description="Tắt: chỉ nhận đơn mang về. Phí giao không tính trên web – quán gọi báo khi xác nhận."
          defaultChecked={Boolean(values.deliveryEnabled)}
        />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Ghi chú giao hàng</legend>
        <p className="text-sm text-stone-600">
          Hiện cho khách khi chọn “Giao tận nơi”, vd. vùng giao và phí giao. Để trống nếu không cần.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <TextAreaField
            name="deliveryNoteVi"
            label="Tiếng Việt"
            rows={3}
            maxLength={500}
            defaultValue={values.deliveryNoteVi}
            placeholder="Giao trong bán kính 3 km. Phí giao 15.000đ – miễn phí đơn từ 200.000đ."
            error={errors.deliveryNoteVi}
          />
          <TextAreaField
            name="deliveryNoteEn"
            label="Tiếng Anh (tuỳ chọn)"
            rows={3}
            maxLength={500}
            defaultValue={values.deliveryNoteEn}
            placeholder="Delivery within 3 km. Fee 15,000 VND – free from 200,000 VND."
            error={errors.deliveryNoteEn}
          />
        </div>
      </fieldset>

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Đang lưu…" : "Lưu"}
      </button>
    </form>
  );
}
