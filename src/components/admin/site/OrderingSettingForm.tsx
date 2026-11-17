"use client";

import Link from "next/link";
import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { CheckboxField, FormMessage, primaryButtonClass, TextAreaField, TextField, FormActions } from "../FormFields";

export type OrderingSettingFormValues = {
  orderingEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryNoteVi: string;
  deliveryNoteEn: string;
  deliveryFeePerKm: string;
  deliveryMaxKm: string;
  deliveryMinFee: string;
  freeDeliveryFrom: string;
  surchargeAmount: string;
  surchargeLabelVi: string;
  surchargeLabelEn: string;
  autoCancelMinutes: string;
};

export type DeliveryReadiness = { shopLocation: boolean; apiKey: boolean; mapKey: boolean };

/** Công tắc đặt hàng online (ADR 0002) + bảng phí giao theo quãng đường (ADR 0003). Lỗi → giữ dữ liệu đã nhập. */
export function OrderingSettingForm({
  action,
  initial,
  readiness,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: OrderingSettingFormValues;
  readiness: DeliveryReadiness;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { ...initial, ...state.values } as OrderingSettingFormValues;
  const errors = state.fieldErrors ?? {};
  const formKey = JSON.stringify(state.values ?? initial) + state.status;
  const ready = readiness.shopLocation && readiness.apiKey && readiness.mapKey;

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
          description="Khách ghim điểm giao trên bản đồ, web tự tính phí theo quãng đường và hiện TỔNG TIỀN trước khi đặt. Tắt: chỉ nhận mang về."
          defaultChecked={Boolean(values.deliveryEnabled)}
        />
        <TextField
          name="autoCancelMinutes"
          label="Tự huỷ đơn chưa nhận sau (phút) *"
          hint="Đơn “Mới” quá số phút này mà chưa ai bấm “Nhận đơn” sẽ tự huỷ, khách thấy ngay trên trang theo dõi đơn. 0 = không tự huỷ."
          inputMode="numeric"
          defaultValue={values.autoCancelMinutes}
          maxLength={2}
          error={errors.autoCancelMinutes}
        />
        <div
          data-delivery-readiness
          className={`rounded-lg border p-3 text-sm ${ready ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-300 bg-amber-50 text-amber-950"}`}
        >
          <p className="mb-1 font-medium">
            {ready ? "Giao hàng sẵn sàng." : "Khách CHƯA chọn được giao tận nơi cho tới khi đủ các mục sau:"}
          </p>
          <ul className="space-y-0.5">
            <ReadyItem ok={readiness.shopLocation}>
              Toạ độ quán –{" "}
              <Link href="/admin/settings/branch" className="font-medium underline">
                nhập ở Thông tin quán
              </Link>
            </ReadyItem>
            <ReadyItem ok={readiness.apiKey}>Khoá Google Maps cho máy chủ (`GOOGLE_MAPS_API_KEY` trong .env)</ReadyItem>
            <ReadyItem ok={readiness.mapKey}>
              Khoá Google Maps cho bản đồ (`NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` trong .env, cần build lại)
            </ReadyItem>
          </ul>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Phí giao hàng</legend>
        <p className="text-sm text-stone-600">
          Phí = quãng đường xe máy × đơn giá mỗi km (km làm tròn lên 0,1 – phí làm tròn lên 1.000đ). Ví dụ 5.000đ/km: 3,2
          km = 16.000đ. Phí đã hiện cho khách lúc đặt là phí cuối cùng – không sửa được sau.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            name="deliveryFeePerKm"
            label="Đơn giá mỗi km (đ) *"
            inputMode="numeric"
            defaultValue={values.deliveryFeePerKm}
            maxLength={12}
            error={errors.deliveryFeePerKm}
          />
          <TextField
            name="deliveryMaxKm"
            label="Bán kính giao tối đa (km) *"
            inputMode="decimal"
            defaultValue={values.deliveryMaxKm}
            maxLength={4}
            hint="Theo quãng đường xe máy. Phở đi xa bánh nở, nước nguội – nên 4–5 km."
            error={errors.deliveryMaxMeters}
          />
          <TextField
            name="deliveryMinFee"
            label="Phí giao tối thiểu (đ)"
            inputMode="numeric"
            defaultValue={values.deliveryMinFee}
            maxLength={12}
            hint="Để trống = không có. Vd. 10.000 thì quãng ngắn vẫn tính 10.000đ."
            error={errors.deliveryMinFee}
          />
          <TextField
            name="freeDeliveryFrom"
            label="Miễn phí giao khi tiền món từ (đ)"
            inputMode="numeric"
            defaultValue={values.freeDeliveryFrom}
            maxLength={12}
            hint="Để trống = không miễn phí."
            error={errors.freeDeliveryFrom}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Phụ phí mưa / cao điểm</legend>
        <p className="text-sm text-stone-600">
          Nhân viên trực bật/tắt ở trang{" "}
          <Link href="/admin/orders" className="font-medium text-red-700 underline">
            Đơn hàng
          </Link>
          . Khi bật, khách thấy dòng phụ phí riêng TRƯỚC khi đặt; chỉ áp cho đơn giao.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <TextField
            name="surchargeAmount"
            label="Số tiền (đ) *"
            inputMode="numeric"
            defaultValue={values.surchargeAmount}
            maxLength={12}
            error={errors.surchargeAmount}
          />
          <TextField
            name="surchargeLabelVi"
            label="Tên hiện cho khách"
            defaultValue={values.surchargeLabelVi}
            maxLength={40}
            placeholder="Phụ phí trời mưa"
            error={errors.surchargeLabelVi}
          />
          <TextField
            name="surchargeLabelEn"
            label="Tên tiếng Anh"
            defaultValue={values.surchargeLabelEn}
            maxLength={40}
            placeholder="Rain surcharge"
            error={errors.surchargeLabelEn}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold text-stone-900">Ghi chú giao hàng</legend>
        <p className="text-sm text-stone-600">
          Hiện cho khách khi chọn “Giao tận nơi”, vd. cách đóng gói. Phí đã tính tự động, không cần ghi ở đây.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <TextAreaField
            name="deliveryNoteVi"
            label="Tiếng Việt"
            rows={3}
            maxLength={500}
            defaultValue={values.deliveryNoteVi}
            placeholder="Nước dùng đóng riêng, bánh phở để riêng để không bị nở."
            error={errors.deliveryNoteVi}
          />
          <TextAreaField
            name="deliveryNoteEn"
            label="Tiếng Anh (tuỳ chọn)"
            rows={3}
            maxLength={500}
            defaultValue={values.deliveryNoteEn}
            placeholder="Broth and noodles are packed separately."
            error={errors.deliveryNoteEn}
          />
        </div>
      </fieldset>

      <FormActions>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} flex-1 sm:flex-none`}>
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
      </FormActions>
    </form>
  );
}

function ReadyItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li>
      <span aria-hidden className="mr-1.5">
        {ok ? "✓" : "✗"}
      </span>
      <span className="sr-only">{ok ? "Đã có: " : "Chưa có: "}</span>
      {children}
    </li>
  );
}
