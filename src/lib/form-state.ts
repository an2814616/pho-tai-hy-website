/** Kết quả trả về cho form dùng `useActionState`. `values` giữ lại dữ liệu đã nhập khi lỗi. */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string | boolean>;
  /** Bí mật hiện **một lần** (vd. mật khẩu tạm). Không lưu, không ghi nhật ký. */
  secret?: string;
};

export const INITIAL_FORM_STATE: FormState = { status: "idle" };
