"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";

/** Kéo xuống quá chừng này (px) hoặc vuốt nhanh → đóng bảng. */
const DISMISS_DISTANCE = 110;
const DISMISS_VELOCITY = 0.6; // px/ms
const EASE_OUT = "cubic-bezier(0.2, 0, 0, 1)";

/** Chờ ảnh trong bảng (nội dung tải trong Suspense) tối đa chừng này rồi mới bay; quá → trượt lên như thường. */
const FLY_WAIT_MS = 700;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => window.matchMedia("(min-width: 768px)").matches;

/**
 * Chi tiết món dạng bảng trượt, mở đè lên trang đang xem (intercepting route `@modal/(.)thuc-don/[slug]`).
 * Link món vẫn là `/thuc-don/<slug>`: mở thẳng / tải lại → trang chi tiết đầy đủ như cũ.
 * Bảng nằm ở *layout* của `(.)thuc-don` → hiện ngay khi bấm (nội dung đến sau, có `loading.tsx`),
 * và đổi món ("Món cùng loại") dùng lại chính bảng đang mở.
 *
 * - `<dialog>` + `showModal()`: trình duyệt tự giữ focus trong bảng, Esc để đóng, phần sau không bấm được.
 * - Đóng (×, bấm nền tối, Esc, vuốt xuống) → `router.back()`: về đúng chỗ đang xem, ô tìm món giữ nguyên chữ.
 *   Nút Back của điện thoại cũng đóng bảng (Next bỏ bảng khi lùi lịch sử).
 * - Ảnh "bay": thẻ món có `data-dish-photo=<slug>`, ảnh trong bảng có `data-dish-photo-target=<slug>` →
 *   ảnh lớn bắt đầu đúng chỗ ảnh thẻ rồi phóng ra (Web Animations, không thư viện). Thẻ không thấy trên màn hình
 *   (mở từ trang khác, đang bị lọc) → bảng trượt từ dưới lên (máy tính: hiện dần). Giảm chuyển động → không hiệu ứng.
 */
export function MenuItemSheet({ closeLabel, children }: { closeLabel: string; children: ReactNode }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);

  const close = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || closingRef.current) return;
    closingRef.current = true;
    if (reducedMotion()) {
      router.back();
      return;
    }
    const from = dialog.style.transform || "translateY(0)";
    dialog.style.transform = "";
    const out = isDesktop()
      ? dialog.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.97)" }], { duration: 160 })
      : dialog.animate([{ transform: from }, { transform: "translateY(100%)" }], { duration: 200, easing: "ease-in" });
    fadeBackdrop(dialog, 1, 0, 200);
    out.onfinish = () => {
      dialog.style.opacity = "0"; // giữ ẩn cho tới khi Next gỡ bảng
      router.back();
    };
  }, [router]);

  // Mở bảng + hiệu ứng vào. Cleanup chạy cả khi Next chỉ *ẩn* bảng (giữ trong <Activity> để Back hiện lại)
  // → phải đóng dialog, nếu không bảng ẩn vẫn "modal" và khoá cả trang.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.style.opacity = "";
    closingRef.current = false;

    let stopWaiting = () => {};
    if (!reducedMotion()) {
      // Nền tối hiện ngay (khách biết đã bấm). Bảng chờ ảnh món tối đa FLY_WAIT_MS: thẻ món còn trên màn hình
      // → ảnh bay từ thẻ; không thì (hoặc mạng chậm) → bảng trượt lên với khung chờ.
      fadeBackdrop(dialog, 0, 1, 220);
      dialog.style.opacity = "0";
      stopWaiting = whenTargetReady(dialog, FLY_WAIT_MS, (ready) => {
        dialog.style.opacity = "";
        if (!(ready && flyPhoto(dialog))) slideIn(dialog);
      });
    }

    return () => {
      stopWaiting();
      if (dialog.open) dialog.close();
      // Bảng đã đóng → trả focus về thẻ món vừa bấm (không cuộn trang).
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  // Vuốt xuống để đóng (chỉ khi bảng đang ở đầu). Touch events không passive để chặn trình duyệt kéo cả trang.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let startY = 0;
    let startTime = 0;
    let dy = 0;
    let dragging = false;
    let tracking = false;

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || closingRef.current) return;
      // Không kéo khi đang chạm vào ô cuộn ngang ("Món cùng loại") hay nút trong bảng chọn tuỳ chọn.
      tracking = dialog.scrollTop <= 0;
      dragging = false;
      startY = e.touches[0].clientY;
      startTime = e.timeStamp;
      dy = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      dy = e.touches[0].clientY - startY;
      if (!dragging) {
        if (dy > 8 && dialog.scrollTop <= 0) dragging = true;
        else if (dy < 0) tracking = false; // kéo lên = cuộn nội dung bình thường
        if (!dragging) return;
      }
      e.preventDefault();
      dialog.style.transform = `translateY(${Math.max(0, dy)}px)`;
    };
    const onEnd = (e: TouchEvent) => {
      if (!dragging) return;
      dragging = false;
      tracking = false;
      const velocity = dy / Math.max(1, e.timeStamp - startTime);
      if (dy > DISMISS_DISTANCE || velocity > DISMISS_VELOCITY) {
        close();
      } else {
        const from = dialog.style.transform;
        dialog.style.transform = "";
        dialog.animate([{ transform: from }, { transform: "translateY(0)" }], { duration: 200, easing: EASE_OUT });
      }
    };

    dialog.addEventListener("touchstart", onStart, { passive: true });
    dialog.addEventListener("touchmove", onMove, { passive: false });
    dialog.addEventListener("touchend", onEnd);
    dialog.addEventListener("touchcancel", onEnd);
    return () => {
      dialog.removeEventListener("touchstart", onStart);
      dialog.removeEventListener("touchmove", onMove);
      dialog.removeEventListener("touchend", onEnd);
      dialog.removeEventListener("touchcancel", onEnd);
    };
  }, [close]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={closeLabel}
      onCancel={(e) => {
        e.preventDefault(); // Esc: đóng có hiệu ứng + lùi lịch sử, không để trình duyệt tự đóng
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close(); // bấm vào nền tối quanh bảng
        // Bấm "Món cùng loại" → món mới thay trong bảng này → lên đầu bảng.
        else if ((e.target as Element).closest("a[href]")) e.currentTarget.scrollTo({ top: 0 });
      }}
      className="dish-sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-paper p-0 text-ink shadow-lift backdrop:bg-ink/55 md:inset-0 md:m-auto md:max-h-[88dvh] md:max-w-5xl md:rounded-lg"
    >
      {/* Thanh kéo (gợi ý vuốt xuống) + nút đóng, dính đầu bảng khi cuộn. */}
      <div data-sheet-fade className="sticky top-0 z-20 flex h-12 items-start justify-center bg-gradient-to-b from-paper via-paper/90 to-transparent md:h-0">
        <span aria-hidden="true" className="mt-2.5 h-1.5 w-11 rounded-full bg-ink/20 md:hidden" />
        <button
          type="button"
          onClick={close}
          aria-label={closeLabel}
          className="absolute right-2 top-1 flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink shadow-card ring-1 ring-ink/10 transition-colors hover:bg-white md:right-3 md:top-3"
        >
          <CloseIcon width={20} height={20} />
        </button>
      </div>
      <div className="px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-10 md:pb-10 md:pt-14">{children}</div>
    </dialog>
  );
}

function slideIn(dialog: HTMLDialogElement) {
  if (isDesktop()) {
    dialog.animate([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "scale(1)" }], {
      duration: 220,
      easing: EASE_OUT,
    });
  } else {
    dialog.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 300, easing: EASE_OUT });
  }
}

/** Ảnh món đang hiện trong bảng (món trước có thể còn trong DOM ở dạng ẩn). */
function visibleTarget(dialog: HTMLDialogElement): HTMLElement | undefined {
  return [...dialog.querySelectorAll<HTMLElement>("[data-dish-photo-target]")].find((el) => el.getClientRects().length > 0);
}

/** Ảnh món trên thẻ (ngoài bảng) nếu đang thấy trên màn hình. */
function cardPhoto(slug: string | undefined): HTMLElement | null {
  if (!slug) return null;
  const source = document.querySelector<HTMLElement>(`[data-dish-photo="${CSS.escape(slug)}"]`);
  if (!source || source.closest("dialog")) return null;
  const r = source.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight ? source : null;
}

/** Gọi `done(true)` khi ảnh trong bảng đã có trong DOM và tải xong ảnh, hoặc `done(false)` khi quá `timeout`. */
function whenTargetReady(dialog: HTMLDialogElement, timeout: number, done: (ready: boolean) => void): () => void {
  let finished = false;
  const finish = (ready: boolean) => {
    if (finished) return;
    finished = true;
    observer.disconnect();
    window.clearTimeout(timer);
    done(ready);
  };
  const check = () => {
    const img = visibleTarget(dialog)?.querySelector("img");
    if (!img) return;
    if (img.complete) finish(true);
    else img.addEventListener("load", () => finish(true), { once: true });
  };
  const observer = new MutationObserver(check);
  observer.observe(dialog, { childList: true, subtree: true });
  const timer = window.setTimeout(() => finish(false), timeout);
  check();
  return () => {
    finished = true;
    observer.disconnect();
    window.clearTimeout(timer);
  };
}

function fadeBackdrop(dialog: HTMLDialogElement, from: number, to: number, duration: number) {
  try {
    dialog.animate([{ opacity: from }, { opacity: to }], { duration, pseudoElement: "::backdrop", fill: "forwards" });
  } catch {
    // Trình duyệt chưa hỗ trợ animate ::backdrop → nền tối hiện ngay, không sao.
  }
}

/**
 * Ảnh bay từ thẻ món (ngoài bảng) tới ảnh lớn trong bảng. Thẻ vuông còn ảnh lớn 4:3 → phóng theo kiểu "cover"
 * rồi cắt (clip-path) đúng khung thẻ, để ảnh không bị méo trong lúc bay. Trả `false` nếu không bay được.
 */
function flyPhoto(dialog: HTMLDialogElement): boolean {
  const target = visibleTarget(dialog);
  const source = cardPhoto(target?.dataset.dishPhotoTarget);
  if (!source || !target) return false;
  const a = source.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (b.width === 0) return false;

  const scale = Math.max(a.width / b.width, a.height / b.height);
  const tx = a.left + a.width / 2 - (b.left + (b.width * scale) / 2);
  const ty = a.top + a.height / 2 - (b.top + (b.height * scale) / 2);
  const insetX = (b.width - a.width / scale) / 2;
  const insetY = (b.height - a.height / scale) / 2;
  const radius = parseFloat(getComputedStyle(source).borderTopLeftRadius) || 0;

  target.animate(
    [
      {
        transformOrigin: "0 0",
        transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
        clipPath: `inset(${insetY}px ${insetX}px round ${radius / scale}px)`,
      },
      { transformOrigin: "0 0", transform: "translate(0, 0) scale(1)", clipPath: "inset(0px 0px round 0px)" },
    ],
    { duration: 380, easing: EASE_OUT },
  );
  // Nền giấy + chữ trong bảng hiện dần quanh ảnh đang bay.
  dialog.animate([{ backgroundColor: "rgb(247 242 234 / 0)" }, { backgroundColor: "rgb(247 242 234 / 1)" }], {
    duration: 260,
    easing: "ease-out",
  });
  for (const el of dialog.querySelectorAll<HTMLElement>("[data-sheet-fade]")) {
    el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
      duration: 300,
      delay: 120,
      easing: EASE_OUT,
      fill: "backwards",
    });
  }
  return true;
}
