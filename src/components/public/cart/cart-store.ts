"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { lineKey, MAX_OPTIONS_PER_LINE, normalizeOptionIds } from "@/lib/menu-options";

/**
 * Giỏ hàng phía khách (ADR 0002): lưu trong `localStorage` của trình duyệt, không gửi về máy chủ
 * cho tới khi khách bấm đặt hàng. Tên + giá lưu kèm chỉ để hiện "tạm tính" – **máy chủ luôn tính lại giá**.
 *
 * Dùng `useSyncExternalStore`: server (và lần render đầu khi hydrate) thấy giỏ rỗng, sau đó đọc
 * `localStorage` → không lệch hydration. Đồng bộ giữa các tab qua sự kiện `storage`.
 * Mọi thao tác với `localStorage` bọc try/catch (chế độ ẩn danh / bị chặn) → khi đó giỏ chỉ sống trong bộ nhớ.
 */

export type CartLine = {
  slug: string;
  nameVi: string;
  nameEn: string | null;
  /** Đơn giá 1 phần lúc thêm vào giỏ (VNĐ, đã gồm tuỳ chọn) – chỉ để hiển thị */
  price: number;
  qty: number;
  /** Id tuỳ chọn đã chọn (topping / sở thích – ADR 0004), đã sắp xếp. Không có = món không tuỳ chọn. */
  options?: string[];
};

/** Khoá của một dòng giỏ (món + bộ tuỳ chọn). */
export function cartLineKey(line: Pick<CartLine, "slug" | "options">): string {
  return lineKey(line.slug, line.options);
}

export type CartProduct = Omit<CartLine, "qty">;

import { MAX_LINES, MAX_QTY } from "./limits";

export { MAX_LINES, MAX_QTY };

const STORAGE_KEY = "pth-cart-v1";
const EMPTY: CartLine[] = [];

let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();

function isLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.slug === "string" &&
    v.slug.length > 0 &&
    v.slug.length <= 200 &&
    typeof v.nameVi === "string" &&
    (v.nameEn === null || typeof v.nameEn === "string") &&
    Number.isInteger(v.price) &&
    (v.price as number) >= 0 &&
    Number.isInteger(v.qty) &&
    (v.qty as number) >= 1 &&
    (v.qty as number) <= MAX_QTY &&
    (v.options === undefined ||
      (Array.isArray(v.options) &&
        v.options.length <= MAX_OPTIONS_PER_LINE &&
        v.options.every((id) => typeof id === "string" && id.length > 0 && id.length <= 40)))
  );
}

function load(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    const valid = parsed.filter(isLine).slice(0, MAX_LINES);
    return valid.length > 0 ? valid : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): CartLine[] {
  if (lines === null) lines = load();
  return lines;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY;
}

function emit() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  lines = load();
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function save(next: CartLine[]) {
  lines = next.length > 0 ? next : EMPTY;
  try {
    if (lines.length > 0) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Không lưu được (ẩn danh / bị chặn) → giữ trong bộ nhớ của tab này.
  }
  emit();
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Chuẩn hoá sản phẩm: sắp xếp tuỳ chọn; bỏ trường `options` khi rỗng (dòng giống giỏ cũ). */
function normalizeProduct(product: CartProduct): CartProduct {
  const options = normalizeOptionIds(product.options);
  const rest: CartProduct = { slug: product.slug, nameVi: product.nameVi, nameEn: product.nameEn, price: product.price };
  return options.length > 0 ? { ...rest, options } : rest;
}

/**
 * Đặt số lượng một dòng (món + bộ tuỳ chọn; 0 = bỏ khỏi giỏ). Cập nhật luôn tên/giá theo thực đơn đang xem.
 * Giỏ đã đủ `MAX_LINES` dòng thì không thêm dòng mới.
 */
export function setQuantity(product: CartProduct, qty: number) {
  const current = getSnapshot();
  const item = normalizeProduct(product);
  const key = cartLineKey(item);
  const clamped = Math.max(0, Math.min(MAX_QTY, Math.trunc(qty)));
  const index = current.findIndex((line) => cartLineKey(line) === key);

  if (index === -1) {
    if (clamped === 0 || current.length >= MAX_LINES) return;
    save([...current, { ...item, qty: clamped }]);
    track("them-vao-gio", { mon: item.slug });
    return;
  }
  if (clamped === 0) {
    save(current.filter((_, i) => i !== index));
    return;
  }
  save(current.map((line, i) => (i === index ? { ...item, qty: clamped } : line)));
}

/** Thêm `qty` phần vào dòng (cộng dồn nếu đã có cùng món + cùng tuỳ chọn). false = giỏ đã đầy dòng. */
export function addToCart(product: CartProduct, qty: number): boolean {
  const current = getSnapshot();
  const key = cartLineKey(normalizeProduct(product));
  const existing = current.find((line) => cartLineKey(line) === key);
  if (!existing && current.length >= MAX_LINES) return false;
  setQuantity(product, (existing?.qty ?? 0) + qty);
  return true;
}

/** Tổng số phần của một món trong giỏ (mọi bộ tuỳ chọn). */
export function slugCount(cart: CartLine[], slug: string): number {
  return cart.reduce((sum, line) => (line.slug === slug ? sum + line.qty : sum), 0);
}

export function clearCart() {
  save(EMPTY);
}

export function cartCount(cart: CartLine[]): number {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}

export function cartSubtotal(cart: CartLine[]): number {
  return cart.reduce((sum, line) => sum + line.price * line.qty, 0);
}
