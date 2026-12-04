"use client";

import { useActionState } from "react";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { FormMessage } from "../FormFields";

const inputClass =
  "mt-1 block min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base font-normal text-stone-900 focus:border-red-700 focus:outline-none sm:text-sm";

/** Sửa chú thích ảnh ngay trong thẻ ảnh. */
export function AltForm({
  action,
  id,
  altVi,
  altEn,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  altVi: string;
  altEn: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
  const values = { altVi, altEn, ...state.values } as { altVi: string; altEn: string };

  return (
    <form key={JSON.stringify(state.values ?? null)} action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <label className="block text-xs font-medium text-stone-700">
        Chú thích VI
        <input name="altVi" defaultValue={values.altVi} maxLength={200} className={inputClass} />
      </label>
      <label className="block text-xs font-medium text-stone-700">
        Chú thích EN
        <input name="altEn" defaultValue={values.altEn} maxLength={200} className={inputClass} />
      </label>
      <FormMessage message={state.message} tone={state.status === "success" ? "success" : "error"} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-stone-100 px-3 text-sm font-medium text-stone-800 hover:bg-stone-200 disabled:opacity-60"
      >
        {pending ? "Đang lưu…" : "Lưu chú thích"}
      </button>
    </form>
  );
}
