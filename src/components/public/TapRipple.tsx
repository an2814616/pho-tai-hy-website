"use client";

import { useEffect } from "react";

/**
 * Phản hồi khi chạm cho cả website công khai (gắn một lần trong `PublicShell`):
 * - **lún nhẹ**: nút / link dạng khối thu nhỏ một chút khi nhấn, nhả ra bật lại (`[data-press]` trong globals.css);
 * - **vòng loang**: vòng sáng lan ra từ đúng chỗ ngón tay chạm.
 *
 * Vòng loang vẽ trên một lớp phủ `fixed` trùng khung + bo góc của nút (không chèn gì vào trong nút) → không đổi bố cục,
 * không phải sửa từng component. Bỏ qua: link chữ nằm trong đoạn văn (`display: inline`), phần tử bị tắt, phần tử có
 * `data-no-press`, và khi máy bật giảm chuyển động.
 */
const PRESSABLE = "a[href], button, summary, [role='button'], label[for]";

export function TapRipple() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pressed: HTMLElement | null = null;
    let releaseTimer = 0;

    const release = () => {
      const el = pressed;
      if (!el) return;
      pressed = null;
      el.dataset.press = "up";
      window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        if (el.dataset.press === "up") delete el.dataset.press;
      }, 180);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reduce.matches || event.button !== 0) return;
      const el = (event.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
      if (!el || el.closest("[data-no-press]") || el.matches(":disabled, [aria-disabled='true']")) return;
      const style = getComputedStyle(el);
      if (style.display === "inline" || style.display === "contents") return;

      const rect = el.getBoundingClientRect();
      // Phần tử rộng (dòng món, thẻ) lún ít hơn nút nhỏ để không thấy cả khối co lại.
      el.style.setProperty("--press-scale", rect.width > 260 ? "0.985" : "0.96");
      el.dataset.press = "down";
      pressed = el;

      ripple(event, el, rect, style);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    // Kéo để cuộn trên điện thoại → trình duyệt huỷ nhấn; cuộn bằng bánh xe/khi đang giữ cũng nhả.
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("scroll", release);
      window.clearTimeout(releaseTimer);
    };
  }, []);

  return null;
}

function ripple(event: PointerEvent, el: HTMLElement, rect: DOMRect, style: CSSStyleDeclaration) {
  const layer = document.createElement("span");
  layer.className = "tap-ripple-layer";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: style.borderRadius,
  });

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  // Bán kính tới góc xa nhất → vòng phủ kín nút.
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
  const dot = document.createElement("span");
  dot.className = "tap-ripple";
  Object.assign(dot.style, {
    left: `${x - radius}px`,
    top: `${y - radius}px`,
    width: `${radius * 2}px`,
    height: `${radius * 2}px`,
    // Màu chữ của nút: nút đỏ chữ kem → loang kem; nút viền đỏ → loang đỏ.
    backgroundColor: style.color,
  });

  layer.append(dot);
  document.body.append(layer);
  dot.addEventListener("animationend", () => layer.remove(), { once: true });
  // Phòng khi animation không chạy (tab ẩn ngay lúc chạm).
  window.setTimeout(() => layer.remove(), 1200);
}
