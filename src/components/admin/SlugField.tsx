"use client";

import { useState } from "react";
import { slugify } from "@/lib/slug";
import { TextField } from "./FormFields";

/**
 * Ô đường dẫn. Thêm mới: để trống = tự tạo từ tên tiếng Việt (gợi ý hiện ở placeholder).
 * Sửa: đổi khác giá trị đã lưu → cảnh báo link cũ sẽ hỏng.
 */
export function SlugField({
  defaultValue,
  savedSlug,
  nameVi,
  publicPrefix,
  error,
}: {
  defaultValue: string;
  savedSlug?: string;
  nameVi: string;
  publicPrefix: string;
  error?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const changed = savedSlug !== undefined && value.trim() !== savedSlug;
  const preview = value.trim() || slugify(nameVi);

  return (
    <div>
      <TextField
        name="slug"
        label="Đường dẫn (URL)"
        defaultValue={defaultValue}
        placeholder={slugify(nameVi) || "vd. pho-tai"}
        onChange={(event) => setValue(event.target.value)}
        autoCapitalize="none"
        spellCheck={false}
        error={error}
        hint={
          <>
            {savedSlug === undefined && "Để trống sẽ tự tạo từ tên tiếng Việt. "}
            Link: <code>{publicPrefix}{preview || "…"}</code>
          </>
        }
      />
      {changed && (
        <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ⚠️ Đổi đường dẫn sẽ làm <strong>link cũ ({publicPrefix}{savedSlug}) không mở được nữa</strong>, kể
          cả link đã chia sẻ trên Facebook, Zalo, Google. Chỉ đổi khi thật cần.
        </p>
      )}
    </div>
  );
}
