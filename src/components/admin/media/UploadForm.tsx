"use client";

import { useActionState, useState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage, primaryButtonClass, TextField } from "../FormFields";

const MAX_BYTES = 10 * 1024 * 1024; // khớp src/server/media/process.ts

export function UploadForm({
  action,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const [clientError, setClientError] = useState<string | null>(null);
  const fileError = clientError ?? state.fieldErrors?.file;

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem("file") as HTMLInputElement | null;
        const file = input?.files?.[0];
        if (file && file.size > MAX_BYTES) {
          event.preventDefault();
          setClientError("Ảnh lớn hơn 10MB. Hãy chọn ảnh nhỏ hơn.");
        }
      }}
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-4"
    >
      <h2 className="font-semibold text-stone-900">Tải ảnh lên</h2>
      <FormMessage
        message={state.status === "success" ? state.message : undefined}
        tone="success"
      />
      <div>
        <label htmlFor="file" className="mb-1 block text-sm font-medium text-stone-800">
          Ảnh (JPEG, PNG, WebP · tối đa 10MB)
        </label>
        <input
          id="file"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          required
          onChange={() => setClientError(null)}
          aria-invalid={fileError ? true : undefined}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-4 file:py-2 file:font-medium"
        />
        {fileError && <p className="mt-1 text-sm text-red-700">{fileError}</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="altVi"
          label="Chú thích (tiếng Việt)"
          placeholder="vd. Tô phở tái nước dùng trong"
          maxLength={200}
          hint="Mô tả ngắn nội dung ảnh – giúp Google và người khiếm thị."
          error={state.fieldErrors?.altVi}
        />
        <TextField name="altEn" label="Chú thích (tiếng Anh)" maxLength={200} />
      </div>
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Đang tải lên và nén ảnh…" : "Tải lên"}
      </button>
    </form>
  );
}
