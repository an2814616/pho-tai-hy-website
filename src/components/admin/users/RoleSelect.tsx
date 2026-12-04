const ROLE_OPTIONS = [
  { value: "EDITOR", label: "Biên tập (EDITOR)", hint: "Sửa thực đơn, bài viết, ảnh" },
  { value: "ADMIN", label: "Chủ quán (ADMIN)", hint: "Toàn quyền, kể cả cấu hình và người dùng" },
] as const;

/** Ô chọn vai trò. `disabled` dùng cho dòng của chính mình (không tự đổi vai trò). */
export function RoleSelect({
  id,
  defaultValue,
  error,
  disabled,
}: {
  id: string;
  defaultValue: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-800">
        Vai trò *
      </label>
      <select
        id={id}
        name="role"
        defaultValue={defaultValue}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-red-700 focus:outline-none disabled:bg-stone-100 disabled:text-stone-500"
      >
        {ROLE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {/* select bị disabled không được gửi đi → gửi kèm giá trị hiện tại */}
      {disabled && <input type="hidden" name="role" value={defaultValue} />}
      {error ? (
        <p className="mt-1 text-sm text-red-700">{error}</p>
      ) : (
        <p className="mt-1 text-xs text-stone-500">{ROLE_OPTIONS.find((o) => o.value === defaultValue)?.hint}</p>
      )}
    </div>
  );
}
