"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

type Poll = { count: number; latest: string | null };

const STORAGE_KEY = "pth-order-bell";
const POLL_SECONDS = 15;
const TITLE_PREFIX = /^\(\d+\) /;

function readEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

const CHANGE_EVENT = "pth-order-bell-change";
let sessionValue: boolean | null = null; // khi không lưu được localStorage

function getEnabled(): boolean {
  return sessionValue ?? readEnabled();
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

/**
 * Báo đơn mới trên mọi trang CMS (bước 16d): hỏi máy chủ mỗi 15 giây khi tab đang hiện; có đơn mới hơn lần trước
 * → kêu "ting" (nếu máy này đã bật chuông), tiêu đề tab "(n) …", dải "Có n đơn mới" ở các trang khác trang Đơn hàng.
 * Trình duyệt chặn tự phát âm thanh nên phải bấm "Bật chuông" một lần (lưu trên máy này).
 */
export function NewOrderBell({
  initial,
  poll,
}: {
  initial: Poll;
  poll: () => Promise<Poll>;
}) {
  const pathname = usePathname();
  const [state, setState] = useState(initial);
  const enabled = useSyncExternalStore(subscribeEnabled, getEnabled, () => false);
  const [audioState, setAudioState] = useState<AudioContextState | "none">("none");
  const audio = useRef<AudioContext | null>(null);
  const lastLatest = useRef(initial.latest);

  const ensureAudio = useCallback(() => {
    if (!audio.current) {
      const ctx = new AudioContext();
      ctx.addEventListener("statechange", () => setAudioState(ctx.state));
      audio.current = ctx;
      void Promise.resolve().then(() => setAudioState(ctx.state));
    }
    if (audio.current.state === "suspended") void audio.current.resume();
    return audio.current;
  }, []);

  // Đã bật từ trước: tải lại trang thì trình duyệt treo âm thanh tới khi người dùng chạm vào trang.
  useEffect(() => {
    if (!enabled) return;
    ensureAudio();
    const wake = () => {
      void audio.current?.resume();
    };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [enabled, ensureAudio]);

  // Hỏi máy chủ định kỳ.
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await poll();
        if (stopped) return;
        const isNewer = next.latest !== null && (lastLatest.current === null || next.latest > lastLatest.current);
        if (isNewer && enabled && audio.current?.state === "running") ding(audio.current);
        if (next.latest !== null) lastLatest.current = next.latest;
        setState(next);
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

  // Tiêu đề tab: "(2) Đơn hàng – …"
  useEffect(() => {
    const base = document.title.replace(TITLE_PREFIX, "");
    document.title = state.count > 0 ? `(${state.count}) ${base}` : base;
  }, [state.count, pathname]);

  const toggle = () => {
    if (enabled) {
      writeEnabled(false);
      return;
    }
    const ctx = ensureAudio();
    ding(ctx); // chuông thử – cũng "mở khoá" âm thanh nhờ có thao tác bấm
    writeEnabled(true);
  };

  const onOrdersPage = pathname.startsWith("/admin/orders");
  const suspended = enabled && audioState !== "running" && audioState !== "none";

  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-4 pt-3 text-sm" data-order-bell>
      {state.count > 0 && !onOrdersPage && (
        <p
          role="status"
          className="mr-auto flex min-h-11 flex-1 items-center justify-between gap-3 rounded-lg bg-amber-100 px-3 font-medium text-amber-950"
        >
          Có {state.count} đơn mới chờ nhận
          <Link href="/admin/orders" className="font-semibold text-red-800 underline underline-offset-2">
            Xem đơn
          </Link>
        </p>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={enabled}
        className={`min-h-11 rounded-lg px-3 font-medium ring-1 ${
          enabled ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50"
        }`}
      >
        {enabled ? (suspended ? "🔔 Chạm vào trang để mở âm thanh" : "🔔 Chuông đang bật") : "🔕 Bật chuông đơn mới"}
      </button>
    </div>
  );
}
