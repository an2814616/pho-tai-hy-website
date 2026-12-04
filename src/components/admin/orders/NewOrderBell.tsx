"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconBell, IconBellOff } from "../icons";

/**
 * Báo đơn mới trên mọi trang CMS (bước 16d, giao diện bước 17b). Ba phần dùng chung trạng thái trong module này:
 * - `NewOrderAlerts`: hỏi máy chủ mỗi 15 giây khi tab đang hiện → "ting" khi có đơn mới hơn (nếu máy này bật chuông),
 *   tiêu đề tab "(n) …", dải "Có n đơn mới" ở các trang khác trang Đơn hàng.
 * - `BellToggle`: nút bật/tắt chuông trên header. Trình duyệt chặn tự phát âm thanh nên phải bấm một lần (lưu trên máy).
 * - `useLiveNewOrderCount`: số đơn Mới mới nhất cho huy hiệu trên menu.
 */

type Poll = { count: number; latest: string | null; oldest: string | null; autoCancelMinutes: number };

const STORAGE_KEY = "pth-order-bell";
const POLL_SECONDS = 15;
/** Đơn Mới chờ quá bấy nhiêu phút → dải báo chuyển đỏ + chuông nhắc lại (bước 21a). */
const REMIND_AFTER_MINUTES = 3;
const REMIND_EVERY_SECONDS = 30;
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
    // Xin quyền thông báo của trình duyệt (cần thao tác bấm) để báo cả khi tab CMS bị ẩn.
    try {
      if ("Notification" in window && Notification.permission === "default") {
        void Notification.requestPermission().catch(() => {});
      }
    } catch {
      // Trình duyệt không hỗ trợ – vẫn còn chuông + tiêu đề tab.
    }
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

/* ---------- Đồng hồ phút cho dải báo (không lệch giữa máy chủ và trình duyệt) ---------- */

const CLOCK_MS = 10_000;

function subscribeClock(onChange: () => void) {
  const timer = window.setInterval(onChange, CLOCK_MS);
  return () => window.clearInterval(timer);
}

/** Giờ hiện tại làm tròn 10 giây; `null` khi render trên máy chủ / lần đầu → dải báo dùng chữ trung tính. */
const useClock = () =>
  useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / CLOCK_MS) * CLOCK_MS,
    () => null,
  );

/** Thông báo của trình duyệt (khi tab CMS bị ẩn). Android Chrome không cho `new Notification` → bỏ qua. */
function notify(body: string) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const n = new Notification("Phở Tài Hy – đơn mới", { body, tag: "pth-new-order" });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Không hỗ trợ – vẫn còn chuông + tiêu đề tab.
  }
}

/**
 * Hỏi máy chủ + tiêu đề tab + dải báo (đặt ngay dưới header).
 * Bước 21a/21b: hỏi cả khi tab bị ẩn (trình duyệt có thể giãn nhịp); tab ẩn → thông báo hệ thống;
 * đơn chờ quá `REMIND_AFTER_MINUTES` phút → dải đỏ + đếm ngược tự huỷ + chuông nhắc mỗi `REMIND_EVERY_SECONDS` giây.
 */
export function NewOrderAlerts({ initial, poll }: { initial: Poll; poll: () => Promise<Poll> }) {
  const pathname = usePathname();
  const enabled = useBellEnabled();
  const count = useLiveNewOrderCount(initial.count);
  const now = useClock();
  const [wait, setWait] = useState({ oldest: initial.oldest, autoCancelMinutes: initial.autoCancelMinutes });
  const lastLatest = useRef(initial.latest);

  const waitedMinutes =
    now !== null && wait.oldest !== null && count > 0
      ? Math.max(0, Math.floor((now - Date.parse(wait.oldest)) / 60_000))
      : null;
  const urgent = waitedMinutes !== null && waitedMinutes >= REMIND_AFTER_MINUTES;
  const minutesLeft =
    waitedMinutes !== null && wait.autoCancelMinutes > 0 ? Math.max(0, wait.autoCancelMinutes - waitedMinutes) : null;

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      try {
        const next = await poll();
        if (stopped) return;
        const isNewer = next.latest !== null && (lastLatest.current === null || next.latest > lastLatest.current);
        if (isNewer) {
          if (enabled && audio?.state === "running") ding(audio);
          if (document.visibilityState !== "visible") notify(`Có ${next.count} đơn đang chờ nhận`);
        }
        if (next.latest !== null) lastLatest.current = next.latest;
        setLiveCount(next.count);
        setWait({ oldest: next.oldest, autoCancelMinutes: next.autoCancelMinutes });
      } catch {
        // Mất mạng / phiên hết hạn – thử lại lần sau.
      }
    };
    const timer = window.setInterval(tick, POLL_SECONDS * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, enabled]);

  // Nhắc lại khi có đơn chờ lâu: chuông (nếu bật) + thông báo khi tab ẩn.
  const reminder = useRef({ urgent, enabled, waitedMinutes, minutesLeft });
  useEffect(() => {
    reminder.current = { urgent, enabled, waitedMinutes, minutesLeft };
  });
  useEffect(() => {
    const timer = window.setInterval(() => {
      const r = reminder.current;
      if (!r.urgent) return;
      if (r.enabled && audio?.state === "running") ding(audio);
      if (document.visibilityState !== "visible") {
        notify(
          r.minutesLeft !== null
            ? `Đơn chờ ${r.waitedMinutes} phút – tự huỷ sau ${r.minutesLeft} phút nếu chưa nhận`
            : `Có đơn chờ ${r.waitedMinutes} phút chưa nhận`,
        );
      }
    }, REMIND_EVERY_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Tiêu đề tab: "(2) Đơn hàng | …"
  useEffect(() => {
    const base = document.title.replace(TITLE_PREFIX, "");
    document.title = count > 0 ? `(${count}) ${base}` : base;
  }, [count, pathname]);

  if (count === 0 || pathname.startsWith("/admin/orders")) return null;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4" data-order-bell={urgent ? "urgent" : "new"} role="status">
      <Link
        href="/admin/orders"
        className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2 font-medium ${
          urgent
            ? "border-red-300 bg-red-50 text-red-950 hover:bg-red-100"
            : "border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100"
        }`}
      >
        <span className="flex items-center gap-2.5">
          <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
            <span
              className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none ${
                urgent ? "bg-red-500" : "bg-amber-500"
              }`}
            />
            <span className={`relative inline-flex size-2.5 rounded-full ${urgent ? "bg-red-600" : "bg-amber-600"}`} />
          </span>
          <span>
            Có {count} đơn mới chờ nhận
            {urgent && (
              <span className="block text-sm font-semibold" data-order-wait>
                Đơn lâu nhất đã chờ {waitedMinutes} phút
                {minutesLeft !== null && ` · tự huỷ sau ${minutesLeft} phút`}
              </span>
            )}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-red-800">
          Xem đơn <IconArrowRight width={16} height={16} />
        </span>
      </Link>
    </div>
  );
}
