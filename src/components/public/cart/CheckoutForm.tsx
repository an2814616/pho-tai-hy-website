"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import { formatPrice, orderPath, privacyPath, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { amountToFreeDelivery, formatKm, orderTotals, type DeliveryPricing } from "@/lib/order-pricing";
import { isValidVnPhone } from "@/lib/phone";
import { placeOrder } from "@/server/orders/actions";
import type { OrderFormState } from "@/server/orders/schemas";
import { BagIcon, ScooterIcon } from "../icons";
import { cartCount, cartLineKey, cartSubtotal, clearCart, setQuantity, useCart } from "./cart-store";
import { readSavedDelivery, writeSavedDelivery } from "./delivery-storage";
import { DeliveryPicker, type DeliveryPickerHandle, type PickedDelivery } from "./DeliveryPicker";

/** Dòng gửi lên máy chủ: `price` = đơn giá khách đang thấy (gồm tuỳ chọn), `options` = id tuỳ chọn – ADR 0004. */
export type CheckoutLine = { slug: string; qty: number; price: number; options: string[] };

const INITIAL_ORDER_STATE: OrderFormState = { status: "idle" };

const inputClass =
  "min-h-12 w-full rounded-md border border-paper/15 bg-card px-3 py-2.5 text-base text-paper transition-colors placeholder:text-paper/50 hover:border-paper/40 focus:border-brass-light focus:outline-none focus:ring-3 focus:ring-brass-light/15 aria-[invalid=true]:border-alert aria-[invalid=true]:bg-alert/10";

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
  /** Lỗi số điện thoại báo ngay khi rời ô (không đợi bấm Đặt món); gõ lại thì ẩn cho tới lần rời ô sau. */
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [pricing, setPricing] = useState(initialPricing);
  const [picked, setPicked] = useState<PickedDelivery | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);
  const picker = useRef<DeliveryPickerHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);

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
    if (state.status === "error") {
      // Đưa khách tới ô sai đầu tiên (hoặc thông báo lỗi chung) – form dài, lỗi dễ nằm ngoài màn hình.
      const form = formRef.current;
      const target =
        form?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form?.querySelector<HTMLElement>('[role="alert"]');
      if (target) {
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
        if (target.matches("input, textarea, select")) target.focus({ preventScroll: true });
      }
    }
    if (state.status === "success" && state.code) {
      if (fulfillment === "DELIVERY" && picked) {
        writeSavedDelivery(saveAddress ? { lat: picked.lat, lng: picked.lng, address: values.deliveryAddress } : null);
      }
      track("dat-hang", { hinh_thuc: fulfillment, so_phan: cartCount(cart), tien_mon: cartSubtotal(cart) });
      clearCart();
      router.replace(orderPath(lang, state.code));
      return;
    }
    if (state.removedLines?.length || state.updatedLines?.length) {
      // Máy chủ báo món hết / tuỳ chọn đổi / đổi giá → cập nhật giỏ rồi tải lại thực đơn mới nhất cho trang.
      for (const key of state.removedLines ?? []) {
        const line = cart.find((l) => cartLineKey(l) === key);
        if (line) setQuantity(line, 0);
      }
      for (const item of state.updatedLines ?? []) {
        const line = cart.find((l) => cartLineKey(l) === item.key);
        if (line) setQuantity({ ...line, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }, line.qty);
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
    <form ref={formRef} action={formAction} className="space-y-8" noValidate>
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
        <p role="alert" className="rounded-md border border-alert/50 bg-alert/10 px-4 py-3 text-sm font-medium text-alert">
          {state.message}
        </p>
      )}

      <FormStep n={1} title={t.stepHow}>
      <fieldset>
        <legend className="sr-only">{t.fulfillment}</legend>
        <div className={`grid gap-3 ${canDeliver ? "grid-cols-2" : ""}`}>
          <Choice
            name="fulfillment"
            value="PICKUP"
            checked={fulfillment === "PICKUP"}
            onChange={() => setFulfillment("PICKUP")}
            icon={<BagIcon width={24} height={24} />}
            hint={t.pickupHint}
          >
            {t.pickup}
          </Choice>
          {canDeliver && (
            <Choice
              name="fulfillment"
              value="DELIVERY"
              checked={fulfillment === "DELIVERY"}
              onChange={() => setFulfillment("DELIVERY")}
              icon={<ScooterIcon width={24} height={24} />}
              hint={t.deliveryHint.replace("{perKm}", formatPrice(pricing.feePerKm, lang))}
            >
              {t.delivery}
            </Choice>
          )}
        </div>
        {!canDeliver && <p className="mt-2 text-sm text-paper/75">{t.deliveryOff}</p>}
        {errors.fulfillment && <p className="mt-1.5 text-sm text-alert">{errors.fulfillment}</p>}
        {canDeliver && delivering && (
          <p className="mt-2 text-sm text-paper/75">
            {t.feeRule
              .replace("{perKm}", formatPrice(pricing.feePerKm, lang))
              .replace("{maxKm}", formatKm(pricing.maxMeters, lang))}
          </p>
        )}
        {canDeliver && delivering && deliveryNote && (
          <p className="mt-2 whitespace-pre-line text-sm text-paper/75">{deliveryNote}</p>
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
            className={inputClass}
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
      </FormStep>

      <FormStep n={2} title={t.stepInfo}>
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

      <Field label={t.phone} hint={t.phoneHint} error={phoneError ?? errors.customerPhone}>
        {(id, describedBy) => (
          <input
            id={id}
            name="customerPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            value={values.customerPhone}
            onChange={(event) => {
              set("customerPhone")(event);
              setPhoneError(null);
            }}
            onBlur={(event) => {
              const value = event.target.value.trim();
              setPhoneError(value && !isValidVnPhone(value) ? t.errPhone : null);
            }}
            aria-invalid={Boolean(phoneError ?? errors.customerPhone)}
            aria-describedby={describedBy}
            className={inputClass}
          />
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

      </FormStep>

      <FormStep n={3} title={t.stepReview}>
      <div
        className={`rounded-md border px-3 pt-3 ${errors.consent ? "border-alert bg-alert/10" : "border-paper/15 bg-card"}`}
        data-consent
      >
        <label className="flex cursor-pointer gap-3 text-sm leading-relaxed text-paper">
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
        <Link href={privacyPath(lang)} className="ml-8 inline-flex min-h-11 items-center text-sm text-brass-light underline underline-offset-4">
          {t.privacyLink}
        </Link>
        {errors.consent && <p className="-mt-1 mb-3 ml-8 text-sm font-medium text-alert">{errors.consent}</p>}
      </div>

      {delivering && (
        <label className="flex cursor-pointer gap-3 text-sm leading-relaxed text-paper">
          <input
            type="checkbox"
            checked={saveAddress}
            onChange={(event) => setSaveAddress(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span>{t.saveAddress}</span>
        </label>
      )}

      <section aria-label={t.total} data-order-summary className="space-y-2 rounded-lg bg-paper/[0.06] px-4 py-4 ring-1 ring-paper/15">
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
        <div className="flex items-baseline justify-between gap-4 border-t border-paper/15 pt-2">
          <span className="text-lg font-medium text-paper">{t.total}</span>
          <span data-order-total className="text-2xl font-semibold tabular-nums text-brass-light">
            {delivering && !picked ? "—" : formatPrice(totals.total, lang)}
          </span>
        </div>
        {missingForFree !== null && (
          <p className="text-sm text-paper/75">{t.freeDeliveryHint.replace("{amount}", formatPrice(missingForFree, lang))}</p>
        )}
        <p className="text-sm text-paper/75">{delivering ? t.totalNote : `${t.pickupTotalNote} ${t.totalNote}`}</p>
      </section>

      <p className="text-sm text-paper/75">{t.payOnPickup}</p>
      </FormStep>

      {/*
        Nút Đặt món · tổng tiền: điện thoại dính đáy màn hình (ngay trên thanh Thực đơn · Chỉ đường…) suốt lúc
        khách điền form – luôn thấy tổng tiền và nút gửi. Là phần tử cuối của form nên chỉ dính khi form còn trên màn hình.
      */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-5 border-t border-paper/15 bg-card/95 px-5 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
      <button
        type="submit"
        disabled={!canSubmit}
        className="flex min-h-14 w-full items-center justify-center rounded-sm bg-brand px-5 text-lg font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
      >
        {pending || done
          ? t.submitting
          : delivering && !picked
            ? t.errLocation
            : `${t.submit} · ${formatPrice(totals.total, lang)}`}
      </button>
      </div>
    </form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-paper">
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
      <label htmlFor={id} className="mb-1.5 block font-medium text-paper">
        {label}
      </label>
      {children(id, describedBy)}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-paper/75">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Một phần của form, có số thứ tự: ① Cách nhận · ② Thông tin · ③ Kiểm tra & đặt. */
function FormStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-4" data-form-step={n}>
      <h3 id={id} className="flex items-center gap-2.5 font-display text-xl font-medium text-paper">
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand font-sans text-sm font-semibold text-paper"
        >
          {n}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Thẻ chọn cách nhận: radio thật (bàn phím/trình đọc màn hình dùng được), cả thẻ là vùng bấm. */
function Choice({
  name,
  value,
  checked,
  onChange,
  icon,
  hint,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  icon: ReactNode;
  hint: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`relative flex min-h-24 cursor-pointer flex-col gap-1 rounded-lg border-2 p-3 transition-[border-color,background-color,box-shadow] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brass-light/25 ${
        checked ? "border-brass-light bg-brass-light/10 shadow-card" : "border-paper/15 bg-card hover:border-paper/40"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="absolute right-3 top-3 size-4 accent-brand"
      />
      <span className={checked ? "text-brass-light" : "text-paper/75"}>{icon}</span>
      <span className="pr-5 font-medium leading-snug text-paper">{children}</span>
      <span className="text-sm text-paper/75">{hint}</span>
    </label>
  );
}
