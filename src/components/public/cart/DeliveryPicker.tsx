"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { PlaceSuggestion } from "@/lib/delivery-quote";
import type { Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { formatKm, type DeliveryPricing } from "@/lib/order-pricing";
import { quoteDelivery, resolveDeliveryPlace, searchDeliveryAddress } from "@/server/orders/delivery-actions";
import { readSavedDelivery, type SavedDelivery } from "./delivery-storage";

const DeliveryMap = dynamic(() => import("./DeliveryMap"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-sm border border-paper/15 bg-table" />,
});

type Point = { lat: number; lng: number };
export type PickedDelivery = Point & { meters: number; quote: string };
export type DeliveryPickerHandle = { requote: () => void };

type Status =
  | { kind: "idle" }
  | { kind: "quoting" }
  | { kind: "ok"; meters: number }
  | { kind: "error"; message: string };

const inputClass =
  "w-full rounded-sm border border-paper/15 bg-card px-3 py-2.5 text-base text-paper placeholder:text-paper/50 focus:border-brass-light focus:outline-none";
const ghostButton =
  "inline-flex min-h-11 items-center gap-2 rounded-sm border border-brass-light px-3 text-sm font-medium text-brass-light hover:bg-brand hover:text-paper disabled:opacity-60";

/**
 * Chọn điểm giao: tìm địa chỉ (gợi ý Goong), dùng vị trí hiện tại, chạm / kéo ghim trên bản đồ, hoặc điểm đã lưu.
 * Mỗi lần đổi điểm → máy chủ báo giá quãng đường (đã ký) → báo lên form qua `onQuote`.
 * `ref.requote()` = báo giá lại điểm hiện tại (máy chủ báo báo giá hết hạn).
 */
export function DeliveryPicker({
  ref,
  lang,
  shop,
  shopLabel,
  pricing,
  error,
  onQuote,
  onAddress,
}: {
  ref?: Ref<DeliveryPickerHandle>;
  lang: Lang;
  shop: Point;
  shopLabel: string;
  pricing: DeliveryPricing;
  error?: string;
  onQuote: (picked: PickedDelivery | null) => void;
  onAddress: (address: string, replace: boolean) => void;
}) {
  const t = orderUi[lang];
  const [point, setPoint] = useState<Point | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [mapFailed, setMapFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [saved, setSaved] = useState<SavedDelivery | null>(null);
  const session = useRef<string>("");
  const latestQuote = useRef(0);
  const latestSearch = useRef(0);

  useEffect(() => {
    session.current = crypto.randomUUID();
    // Đọc localStorage sau khi hydrate (không có trên máy chủ).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(readSavedDelivery());
  }, []);

  const pick = useCallback(
    async (lat: number, lng: number, withAddress: boolean) => {
      const id = ++latestQuote.current;
      setPoint({ lat, lng });
      setStatus({ kind: "quoting" });
      onQuote(null);
      let result;
      try {
        result = await quoteDelivery({ lat, lng, lang, withAddress });
      } catch {
        result = { status: "error" as const, message: t.errMapFailed };
      }
      if (id !== latestQuote.current) return; // khách đã chọn điểm khác
      if (result.status === "ok") {
        setStatus({ kind: "ok", meters: result.meters });
        onQuote({ lat, lng, meters: result.meters, quote: result.quote });
        if (result.address) onAddress(result.address, false);
      } else if (result.status === "out") {
        setStatus({
          kind: "error",
          message: t.errOutOfRange
            .replace("{km}", formatKm(result.meters, lang))
            .replace("{maxKm}", formatKm(pricing.maxMeters, lang)),
        });
      } else {
        setStatus({ kind: "error", message: result.message });
      }
    },
    [lang, onAddress, onQuote, pricing.maxMeters, t],
  );

  // Máy chủ báo báo giá hết hạn → form gọi requote() để tính lại điểm đang ghim.
  useImperativeHandle(
    ref,
    () => ({
      requote: () => {
        if (point) void pick(point.lat, point.lng, false);
      },
    }),
    [point, pick],
  );

  // Gợi ý địa chỉ: chờ 400 ms sau lần gõ cuối.
  useEffect(() => {
    const input = query.trim();
    if (input.length < 3) return;
    const id = ++latestSearch.current;
    const timer = setTimeout(async () => {
      const result = await searchDeliveryAddress({ input, session: session.current, lang }).catch(() => null);
      if (id !== latestSearch.current) return;
      if (result?.status === "ok") setSuggestions(result.suggestions);
      else setStatus({ kind: "error", message: result?.message ?? t.errMapFailed });
    }, 400);
    return () => clearTimeout(timer);
  }, [query, lang, t]);

  async function choose(suggestion: PlaceSuggestion) {
    setSuggestions([]);
    setQuery(suggestion.main);
    const result = await resolveDeliveryPlace({ placeId: suggestion.placeId, session: session.current, lang }).catch(
      () => null,
    );
    session.current = crypto.randomUUID(); // mỗi lần chọn xong = 1 phiên tìm kiếm
    if (result?.status !== "ok") {
      setStatus({ kind: "error", message: result?.message ?? t.errMapFailed });
      return;
    }
    onAddress(result.address || `${suggestion.main}, ${suggestion.secondary}`, false);
    await pick(result.lat, result.lng, false);
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setStatus({ kind: "error", message: t.locationDenied });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        void pick(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => {
        setLocating(false);
        setStatus({ kind: "error", message: t.locationDenied });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const shownError = status.kind === "error" ? status.message : status.kind === "idle" ? error : undefined;

  return (
    <div className="space-y-3" data-delivery-picker>
      <p className="font-medium text-paper">{t.location}</p>
      <p className="-mt-2 text-sm text-paper/75">{t.locationHint}</p>

      {saved && (
        <button
          type="button"
          className={`${ghostButton} w-full justify-start text-left`}
          onClick={() => {
            onAddress(saved.address, true);
            void pick(saved.lat, saved.lng, false);
          }}
        >
          <span className="line-clamp-2">
            {t.savedAddress}: {saved.address}
          </span>
        </button>
      )}

      <div className="relative">
        <label className="mb-1.5 block text-sm font-medium text-paper" htmlFor="delivery-search">
          {t.searchAddress}
        </label>
        <input
          id="delivery-search"
          type="search"
          autoComplete="off"
          value={query}
          placeholder={t.searchPlaceholder}
          onChange={(event) => {
            setQuery(event.target.value);
            if (event.target.value.trim().length < 3) setSuggestions([]);
          }}
          className={inputClass}
        />
        {suggestions.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-sm border border-paper/15 bg-card shadow-lg">
            {suggestions.map((s) => (
              <li key={s.placeId}>
                <button
                  type="button"
                  onClick={() => void choose(s)}
                  className="block min-h-11 w-full px-3 py-2 text-left hover:bg-brass-light/10"
                >
                  <span className="block text-paper">{s.main}</span>
                  {s.secondary && <span className="block text-sm text-paper/75">{s.secondary}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button type="button" onClick={useMyLocation} disabled={locating} className={ghostButton}>
        {locating ? t.locating : t.useMyLocation}
      </button>

      {mapFailed ? (
        <p className="rounded-sm border border-paper/15 bg-table px-3 py-2 text-sm text-paper/75">{t.mapUnavailable}</p>
      ) : (
        <>
          <DeliveryMap
            shop={shop}
            point={point}
            onPick={(lat, lng) => void pick(lat, lng, true)}
            onFail={() => setMapFailed(true)}
            label={t.location}
            shopLabel={shopLabel}
          />
          <p className="text-sm text-paper/75">{t.tapMap}</p>
        </>
      )}

      <div aria-live="polite" data-quote-status={status.kind}>
        {status.kind === "quoting" && <p className="text-sm text-paper/75">{t.quoting}</p>}
        {status.kind === "ok" && (
          <p className="text-sm font-medium text-paper">
            {t.distance}: {formatKm(status.meters, lang)}
          </p>
        )}
        {shownError && <p className="text-sm font-medium text-brass-light">{shownError}</p>}
      </div>
    </div>
  );
}
