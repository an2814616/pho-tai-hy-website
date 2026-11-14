"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState, type ReactNode } from "react";
import { orderPath, privacyPath, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { placeOrder } from "@/server/orders/actions";
import type { OrderFormState } from "@/server/orders/schemas";
import { clearCart, setQuantity, useCart } from "./cart-store";

export type CheckoutLine = { slug: string; qty: number; price: number };

const INITIAL_ORDER_STATE: OrderFormState = { status: "idle" };

const inputClass =
  "w-full rounded-sm border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-ink-soft/60 focus:border-brand focus:outline-none aria-[invalid=true]:border-brand";

/**
 * Form gửi đơn. Input có kiểm soát (giữ dữ liệu khi máy chủ trả lỗi). Giỏ gửi dạng JSON trong ô ẩn,
 * kèm giá khách đang thấy để máy chủ phát hiện đổi giá. `token` chống gửi trùng khi bấm 2 lần.
 */
export function CheckoutForm({
  lang,
  lines,
  slots,
  deliveryEnabled,
  deliveryNote,
}: {
  lang: Lang;
  lines: CheckoutLine[];
  slots: string[];
  deliveryEnabled: boolean;
  deliveryNote: string | null;
}) {
  const t = orderUi[lang];
  const router = useRouter();
  const cart = useCart();
  const [state, formAction, pending] = useActionState(placeOrder, INITIAL_ORDER_STATE);
  const [token] = useState(() => crypto.randomUUID());
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [values, setValues] = useState({ customerName: "", customerPhone: "", deliveryAddress: "", note: "", time: "asap" });
  const [consent, setConsent] = useState(false);
  const errors = state.fieldErrors ?? {};
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: event.target.value }));

  useEffect(() => {
    if (state.status === "success" && state.code) {
      clearCart();
      router.replace(orderPath(lang, state.code));
      return;
    }
    if (state.removedSlugs?.length || state.updatedItems?.length) {
      // Máy chủ báo món hết / đổi giá → cập nhật giỏ rồi tải lại thực đơn mới nhất cho trang.
      for (const slug of state.removedSlugs ?? []) {
        const line = cart.find((l) => l.slug === slug);
        if (line) setQuantity(line, 0);
      }
      for (const item of state.updatedItems ?? []) {
        const line = cart.find((l) => l.slug === item.slug);
        if (line) setQuantity(item, line.qty);
      }
      router.refresh();
    }
    // Chỉ chạy khi có kết quả mới từ máy chủ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const done = state.status === "success";
  const canSubmit = lines.length > 0 && !pending && !done;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="cart" value={JSON.stringify(lines)} />
      {/* Ô bẫy cho bot – người dùng không thấy, trình đọc màn hình bỏ qua. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {state.status === "error" && state.message && (
        <p role="alert" className="rounded-sm border border-brand/40 bg-brand/5 px-4 py-3 text-sm font-medium text-brand">
          {state.message}
        </p>
      )}

      <fieldset>
        <legend className="mb-2 font-medium text-ink">{t.fulfillment}</legend>
        <div className="grid gap-2">
          <Choice name="fulfillment" value="PICKUP" checked={fulfillment === "PICKUP"} onChange={() => setFulfillment("PICKUP")}>
            {t.pickup}
          </Choice>
          {deliveryEnabled ? (
            <Choice
              name="fulfillment"
              value="DELIVERY"
              checked={fulfillment === "DELIVERY"}
              onChange={() => setFulfillment("DELIVERY")}
            >
              {t.delivery}
            </Choice>
          ) : (
            <p className="text-sm text-ink-soft">{t.deliveryOff}</p>
          )}
        </div>
        {errors.fulfillment && <p className="mt-1.5 text-sm text-brand">{errors.fulfillment}</p>}
        {deliveryEnabled && fulfillment === "DELIVERY" && deliveryNote && (
          <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{deliveryNote}</p>
        )}
      </fieldset>

      <Field label={t.name} error={errors.customerName}>
        {(id, describedBy) => (
          <input
            id={id}
            name="customerName"
            autoComplete="name"
            maxLength={60}
            value={values.customerName}
            onChange={set("customerName")}
            aria-invalid={Boolean(errors.customerName)}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>

      <Field label={t.phone} hint={t.phoneHint} error={errors.customerPhone}>
        {(id, describedBy) => (
          <input
            id={id}
            name="customerPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            value={values.customerPhone}
            onChange={set("customerPhone")}
            aria-invalid={Boolean(errors.customerPhone)}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>

      {fulfillment === "DELIVERY" && (
        <Field label={t.address} error={errors.deliveryAddress}>
          {(id, describedBy) => (
            <textarea
              id={id}
              name="deliveryAddress"
              autoComplete="street-address"
              rows={2}
              maxLength={200}
              value={values.deliveryAddress}
              onChange={set("deliveryAddress")}
              aria-invalid={Boolean(errors.deliveryAddress)}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
      )}

      <Field label={t.time} error={errors.time}>
        {(id, describedBy) => (
          <select
            id={id}
            name="time"
            value={values.time}
            onChange={set("time")}
            aria-invalid={Boolean(errors.time)}
            aria-describedby={describedBy}
            className={`${inputClass} min-h-11`}
          >
            <option value="asap">{t.asap}</option>
            {slots.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field label={t.note} error={errors.note}>
        {(id, describedBy) => (
          <textarea
            id={id}
            name="note"
            rows={2}
            maxLength={300}
            placeholder={t.notePlaceholder}
            value={values.note}
            onChange={set("note")}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>

      <div>
        <label className="flex cursor-pointer gap-3 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span>{t.consent}</span>
        </label>
        <Link href={privacyPath(lang)} className="ml-8 mt-1 inline-flex min-h-11 items-center text-sm text-brand underline underline-offset-4">
          {t.privacyLink}
        </Link>
        {errors.consent && <p className="ml-8 text-sm text-brand">{errors.consent}</p>}
      </div>

      <p className="text-sm text-ink-soft">{t.payOnPickup}</p>

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex min-h-12 w-full items-center justify-center rounded-sm bg-brand px-5 text-lg font-medium text-paper transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending || done ? t.submitting : t.submit}
      </button>
    </form>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium text-ink">
        {label}
      </label>
      {children(id, describedBy)}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-brand">
          {error}
        </p>
      )}
    </div>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border px-3 ${checked ? "border-brand bg-brand/5" : "border-line bg-white"}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="size-4 accent-brand" />
      <span className="text-ink">{children}</span>
    </label>
  );
}
