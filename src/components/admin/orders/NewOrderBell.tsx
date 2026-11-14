"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { IconArrowRight, IconBell, IconBellOff } from "../icons";

/**
 * Báo đơn mới trên mọi trang CMS (bước 16d, giao diện bước 17b). Ba phần dùng chung trạng thái trong module này:
 * - `NewOrderAlerts`: hỏi máy chủ mỗi 15 giây khi tab đang hiện → "ting" khi có đơn mới hơn (nếu máy này bật chuông),
 *   tiêu đề tab "(n) …", dải "Có n đơn mới" ở các trang khác trang Đơn hàng.
 * - `BellToggle`: nút bật/tắt chuông trên header. Trình duyệt chặn tự phát âm thanh nên phải bấm một lần (lưu trên máy).
 * - `useLiveNewOrderCount`: số đơn Mới mới nhất cho huy hiệu trên menu.
 */

type Poll = { count: number; latest: string | null };

const STORAGE_KEY = "pth-order-bell";
const POLL_SECONDS = 15;
const TITLE_PREFIX = /^\(\d+\) /;

/* ---------- Chuông bật/tắt (localStorage) ---------- */

const CHANGE_EVENT = "pth-order-bell-change";
let sessionValue: boolean | null = null; // khi không lưu được localStorage

function readEnabled(): boolean {
  if (sessionValue !== null) return sessionValue;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function writeEnabled(on: boolean) {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, "on");
    else window.localStorage.removeItem(STORAGE_KEY);
    sessionValue = null;
  } catch {
    sessionValue = on; // không lưu được (chế độ ẩn danh…) – chỉ nhớ trong phiên này
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribeEnabled(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const useBellEnabled = () => useSyncExternalStore(subscribeEnabled, readEnabled, () => false);

/* ---------- Âm thanh (một AudioContext cho cả trang) ---------- */

let audio: AudioContext | null = null;
const audioListeners = new Set<() => void>();

function getAudio(): AudioContext {
  if (!audio) {
    audio = new AudioContext();
    audio.addEventListener("statechange", () => audioListeners.forEach((l) => l()));
  }
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

function subscribeAudio(onChange: () => void) {
  audioListeners.add(onChange);
  return () => {
    audioListeners.delete(onChange);
  };
}

const useAudioState = () =>
  useSyncExternalStore(
    subscribeAudio,
    () => audio?.state ?? "none",
    () => "none",
  );

/** "Ting-ting" ngắn bằng Web Audio – không cần file âm thanh. */
function ding(ctx: AudioContext) {
  const start = ctx.currentTime;
  [880, 1320].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = start + i * 0.18;
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

/* ---------- Số đơn Mới mới nhất (cho huy hiệu menu) ---------- */

let liveCount: number | null = null;
const countListeners = new Set<() => void>();

function setLiveCount(count: number) {
  if (liveCount === count) return;
  liveCount = count;
  countListeners.forEach((l) => l());
}

function subscribeCount(onChange: () => void) {
  countListeners.add(onChange);
  return () => {
    countListeners.delete(onChange);
  };
}

/** Số đơn Mới: giá trị máy chủ lúc tải trang, rồi cập nhật theo mỗi lần chuông hỏi. */
export function useLiveNewOrderCount(initial: number): number {
  const live = useSyncExternalStore(
    subscribeCount,
    () => liveCount,
    () => null,
  );
  return live ?? initial;
}

/* ---------- Thành phần ---------- */

/** Nút chuông trên header. `compact`: chỉ icon (điện thoại). */
export function BellToggle({ compact = false }: { compact?: boolean }) {
  const enabled = useBellEnabled();
  const audioState = useAudioState();
  const suspended = enabled && audioState !== "running" && audioState !== "none";

  // Đã bật từ trước: tải lại trang thì trình duyệt treo âm thanh tới khi người dùng chạm vào trang.
  useEffect(() => {
    if (!enabled) return;
    getAudio();
    const wake = () => {
      void audio?.resume();
    };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [enabled]);

  const toggle = () => {
    if (enabled) {
      writeEnabled(false);
      return;
    }
    ding(getAudio()); // chuông thử – cũng "mở khoá" âm thanh nhờ có thao tác bấm
    writeEnabled(true);
  };

  const label = enabled ? (suspended ? "Chạm vào trang để mở âm thanh" : "Chuông đang bật") : "Bật chuông đơn mới";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={compact ? label : undefined}
      title={label}
      data-bell-toggle
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2.5 text-sm font-medium transition-colors ${
        enabled
          ? suspended
            ? "bg-amber-50 text-amber-900 ring-1 ring-amber-300"
            : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
          : "text-stone-600 ring-1 ring-stone-300 hover:bg-stone-100 hover:text-stone-900"
      }`}
    >
      {enabled ? <IconBell /> : <IconBellOff />}
      {!compact && <span>{label}</span>}
    </button>
  );
}

/** Hỏi máy chủ + tiêu đề tab + dải báo (đặt ngay dưới header). */
export function NewOrderAlerts({ initial, poll }: { initial: Poll; poll: () => Promise<Poll> }) {
  const pathname = usePathname();
  const enabled = useBellEnabled();
  const count = useLiveNewOrderCount(initial.count);
  const lastLatest = useRef(initial.latest);

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await poll();
        if (stopped) return;
        const isNewer = next.latest !== null && (lastLatest.current === null || next.latest > lastLatest.current);
        if (isNewer && enabled && audio?.state === "running") ding(audio);
        if (next.latest !== null) lastLatest.current = next.latest;
        setLiveCount(next.count);
      } catch {
        // Mất mạng / phiên hết hạn – thử lại lần sau.
      }
    };
    const timer = window.setInterval(tick, POLL_SECONDS * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [poll, enabled]);

  // Tiêu đề tab: "(2) Đơn hàng | …"
  useEffect(() => {
    const base = document.title.replace(TITLE_PREFIX, "");
    document.title = count > 0 ? `(${count}) ${base}` : base;
  }, [count, pathname]);

  if (count === 0 || pathname.startsWith("/admin/orders")) return null;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4" data-order-bell>
      <Link
        href="/admin/orders"
        role="status"
        className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 font-medium text-amber-950 hover:bg-amber-100"
      >
        <span className="flex items-center gap-2.5">
          <span className="relative flex size-2.5" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-amber-600" />
          </span>
          Có {count} đơn mới chờ nhận
        </span>
        <span className="flex items-center gap-1 text-sm font-semibold text-red-800">
          Xem đơn <IconArrowRight width={16} height={16} />
        </span>
      </Link>
    </div>
  );
}
