"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { formatPrice, orderPath, privacyPath, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { amountToFreeDelivery, formatKm, orderTotals, type DeliveryPricing } from "@/lib/order-pricing";
import { placeOrder } from "@/server/orders/actions";
import type { OrderFormState } from "@/server/orders/schemas";
import { clearCart, setQuantity, useCart } from "./cart-store";
import { readSavedDelivery, writeSavedDelivery } from "./delivery-storage";
import { DeliveryPicker, type DeliveryPickerHandle, type PickedDelivery } from "./DeliveryPicker";

export type CheckoutLine = { slug: string; qty: number; price: number };

const INITIAL_ORDER_STATE: OrderFormState = { status: "idle" };

const inputClass =
  "w-full rounded-sm border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-ink-soft/60 focus:border-brand focus:outline-none aria-[invalid=true]:border-brand";

/**
 * Form gửi đơn. Input có kiểm soát (giữ dữ liệu khi máy chủ trả lỗi). Giỏ gửi dạng JSON trong ô ẩn,
 * kèm giá khách đang thấy để máy chủ phát hiện đổi giá. `token` chống gửi trùng khi bấm 2 lần.
 * ADR 0003: hiện tổng tiền cuối (món + phí giao theo quãng đường + phụ phí) TRƯỚC khi đặt; gửi kèm báo giá đã ký
 * và tổng đang thấy – máy chủ tính lại, khác thì không tạo đơn mà trả bảng giá mới để hiện lại.
 */
export function CheckoutForm({
  lang,
  lines,
  slots,
  deliveryEnabled,
  deliveryNote,
  pricing: initialPricing,
  shopLocation,
  shopLabel,
}: {
  lang: Lang;
  lines: CheckoutLine[];
  slots: string[];
  deliveryEnabled: boolean;
  deliveryNote: string | null;
  pricing: DeliveryPricing;
  shopLocation: { lat: number; lng: number } | null;
  shopLabel: string;
}) {
  const t = orderUi[lang];
  const router = useRouter();
  const cart = useCart();
  const [state, formAction, pending] = useActionState(placeOrder, INITIAL_ORDER_STATE);
  const [token] = useState(() => crypto.randomUUID());
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [values, setValues] = useState({ customerName: "", customerPhone: "", deliveryAddress: "", note: "", time: "asap" });
  const [consent, setConsent] = useState(false);
  const [pricing, setPricing] = useState(initialPricing);
  const [picked, setPicked] = useState<PickedDelivery | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);
  const picker = useRef<DeliveryPickerHandle>(null);

  // Máy chủ trả bảng giá mới (quán vừa bật phụ phí / đổi đơn giá) → hiện tổng mới ngay trong lần render này.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.pricing) setPricing(state.pricing);
  }
  const errors = state.fieldErrors ?? {};
  const canDeliver = deliveryEnabled && shopLocation !== null;
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: event.target.value }));

  useEffect(() => {
    // Có điểm giao đã lưu → mặc định tick "lưu cho lần sau" (bỏ tick = xoá khi đặt).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveAddress(readSavedDelivery() !== null);
  }, []);

  const onQuote = useCallback((value: PickedDelivery | null) => setPicked(value), []);
  const onAddress = useCallback((address: string, replace: boolean) => {
    setValues((v) => (replace || !v.deliveryAddress.trim() ? { ...v, deliveryAddress: address.slice(0, 200) } : v));
  }, []);

  useEffect(() => {
    if (state.quoteExpired) picker.current?.requote(); // báo giá hết hạn → tính lại điểm đang ghim
    if (state.status === "success" && state.code) {
      if (fulfillment === "DELIVERY" && picked) {
        writeSavedDelivery(saveAddress ? { lat: picked.lat, lng: picked.lng, address: values.deliveryAddress } : null);
      }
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
  const delivering = fulfillment === "DELIVERY";
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const totals = orderTotals(subtotal, fulfillment, delivering ? (picked?.meters ?? null) : null, pricing);
  const missingForFree = delivering ? amountToFreeDelivery(subtotal, pricing) : null;
  const canSubmit = lines.length > 0 && !pending && !done && (!delivering || picked !== null);
  const surchargeLabel = pricing.surcharge
    ? lang === "en"
      ? pricing.surcharge.labelEn || pricing.surcharge.labelVi
      : pricing.surcharge.labelVi
    : "";

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="cart" value={JSON.stringify(lines)} />
      <input type="hidden" name="quote" value={delivering ? (picked?.quote ?? "") : ""} />
      <input type="hidden" name="expectedTotal" value={totals.total} />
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
          {canDeliver ? (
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
        {canDeliver && delivering && (
          <p className="mt-2 text-sm text-ink-soft">
            {t.feeRule
              .replace("{perKm}", formatPrice(pricing.feePerKm, lang))
              .replace("{maxKm}", formatKm(pricing.maxMeters, lang))}
          </p>
        )}
        {canDeliver && delivering && deliveryNote && (
          <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{deliveryNote}</p>
        )}
      </fieldset>

      {canDeliver && delivering && shopLocation && (
        <DeliveryPicker
          ref={picker}
          lang={lang}
          shop={shopLocation}
          shopLabel={shopLabel}
          pricing={pricing}
          error={errors.location}
          onQuote={onQuote}
          onAddress={onAddress}
        />
      )}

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

      {delivering && (
        <Field label={t.addressDetail} error={errors.deliveryAddress}>
          {(id, describedBy) => (
            <textarea
              id={id}
              name="deliveryAddress"
              autoComplete="street-address"
              rows={2}
              maxLength={200}
              placeholder={t.addressPlaceholder}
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

      {delivering && (
        <label className="flex cursor-pointer gap-3 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            checked={saveAddress}
            onChange={(event) => setSaveAddress(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span>{t.saveAddress}</span>
        </label>
      )}

      <section aria-label={t.total} data-order-summary className="space-y-2 rounded-sm border border-line bg-paper px-4 py-3">
        <SummaryRow label={t.subtotal} value={formatPrice(totals.subtotal, lang)} />
        {delivering && (
          <SummaryRow
            label={picked ? `${t.deliveryFee} (${formatKm(picked.meters, lang)})` : t.deliveryFee}
            value={picked ? (totals.deliveryFee === 0 ? t.deliveryFree : formatPrice(totals.deliveryFee, lang)) : "—"}
          />
        )}
        {delivering && totals.surcharge > 0 && (
          <SummaryRow label={surchargeLabel} value={formatPrice(totals.surcharge, lang)} />
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2">
          <span className="text-lg font-medium text-ink">{t.total}</span>
          <span data-order-total className="text-2xl font-semibold tabular-nums text-brand">
            {delivering && !picked ? "—" : formatPrice(totals.total, lang)}
          </span>
        </div>
        {missingForFree !== null && (
          <p className="text-sm text-ink-soft">{t.freeDeliveryHint.replace("{amount}", formatPrice(missingForFree, lang))}</p>
        )}
        <p className="text-sm text-ink-soft">{delivering ? t.totalNote : `${t.pickupTotalNote} ${t.totalNote}`}</p>
      </section>

      <p className="text-sm text-ink-soft">{t.payOnPickup}</p>

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex min-h-12 w-full items-center justify-center rounded-sm bg-brand px-5 text-lg font-medium text-paper transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending || done
          ? t.submitting
          : delivering && !picked
            ? t.errLocation
            : `${t.submit} · ${formatPrice(totals.total, lang)}`}
      </button>
    </form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-ink">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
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
