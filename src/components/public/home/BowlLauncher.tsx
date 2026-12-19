"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type PointerEvent as ReactPointerEvent } from "react";
import { track } from "@/lib/analytics";
import { CloseIcon } from "../icons";
import { BowlGame } from "./BowlGame";

type Props = {
  kicker: string;
  title: string;
  intro: string;
  labels: { open: string; dismiss: string; close: string };
  game: ComponentProps<typeof BowlGame>;
};

/** Cỡ nút tròn (px) – khớp `size-16` bên dưới. */
const SIZE = 64;
/** Khoảng cách tối thiểu tới mép màn hình (px). */
const EDGE = 8;
/** Kéo quá bấy nhiêu px mới tính là "di dời" (dưới ngưỡng = chạm để mở). */
const DRAG_THRESHOLD = 6;
const HIDDEN_KEY = "bowl-launcher-hidden";
const POS_KEY = "bowl-launcher-pos";

type Pos = { x: number; y: number };

/** Kẹp vị trí trong màn hình, chừa thanh hành động dưới đáy (điện thoại). */
function clamp(pos: Pos): Pos {
  const bottomBar = document.querySelector<HTMLElement>("[data-mobile-bar]")?.getBoundingClientRect().height ?? 0;
  const maxX = window.innerWidth - SIZE - EDGE;
  const maxY = window.innerHeight - bottomBar - SIZE - EDGE;
  return { x: Math.round(Math.max(EDGE, Math.min(maxX, pos.x))), y: Math.round(Math.max(EDGE, Math.min(maxY, pos.y))) };
}

function readPos(): Pos | null {
  try {
    const raw = sessionStorage.getItem(POS_KEY);
    if (!raw) return null;
    const pos = JSON.parse(raw) as Partial<Pos>;
    return typeof pos.x === "number" && typeof pos.y === "number" ? clamp({ x: pos.x, y: pos.y }) : null;
  } catch {
    return null;
  }
}

function store(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Trình duyệt chặn lưu (chế độ riêng tư) → chỉ không nhớ, không lỗi.
  }
}

/**
 * Minigame "Giải phẫu tô phở" (trang chủ): nút tròn nổi có ảnh tô phở + quầng sáng thở chậm (`.bowl-fab` trong globals.css).
 * - Chạm → mở trò chơi trong `<dialog>` (điện thoại: trượt từ đáy; máy tính: hộp giữa màn hình).
 * - Giữ và kéo → di dời nút đi khắp màn hình (kẹp trong khung nhìn, chừa thanh dưới đáy); nhớ vị trí trong phiên.
 * - Nút × → ẩn nút trong phiên (sessionStorage).
 * - Điện thoại: chỉ hiện khi khách đã lướt qua "Món nên thử" (không che giá món); máy tính: hiện ngay.
 * Chỉ vẽ sau khi gắn vào trang (cần đọc sessionStorage) – nút nổi nên không làm nhảy bố cục.
 */
export function BowlLauncher({ kicker, title, intro, labels, game }: Props) {
  const [mounted, setMounted] = useState(false);
  const [pastDishes, setPastDishes] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const fab = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Đọc trạng thái phiên sau khi gắn (server không biết sessionStorage) – cố ý setState trong effect.
    let isHidden = false;
    try {
      isHidden = sessionStorage.getItem(HIDDEN_KEY) === "1";
    } catch {}
    /* eslint-disable react-hooks/set-state-in-effect */
    setHidden(isHidden);
    setPos(readPos());
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Vùng theo dõi = 30% dưới màn hình: phần món đã trôi lên khỏi vùng này → nút không còn đè lên giá.
  useEffect(() => {
    const dishes = document.querySelector('section[aria-labelledby="signature"]');
    const observer = new IntersectionObserver(
      ([entry]) => setPastDishes(!dishes || (!entry.isIntersecting && entry.boundingClientRect.top < 0)),
      { rootMargin: "-70% 0px 0px 0px" },
    );
    observer.observe(dishes ?? document.body);
    return () => observer.disconnect();
  }, []);

  // Xoay máy / đổi cỡ cửa sổ → kéo nút về trong màn hình.
  useEffect(() => {
    if (!pos) return;
    const onResize = () => setPos((p) => (p ? clamp(p) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pos]);

  if (!mounted || hidden) return null;

  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const rect = fab.current?.getBoundingClientRect();
    if (!rect) return;
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
    }
    setPos(clamp({ x: d.originX + dx, y: d.originY + dy }));
  }

  function onPointerEnd(event: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    setDragging(false);
    suppressClick.current = true; // vừa kéo xong → không tính là chạm mở
    setPos((p) => {
      if (p) store(POS_KEY, JSON.stringify(p));
      return p;
    });
  }

  function onClick() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setOpen(true);
    track("mo-to-pho");
  }

  function dismiss() {
    store(HIDDEN_KEY, "1");
    setHidden(true);
  }

  // Ảnh thu nhỏ căn vào giữa các điểm chạm (tâm tô), không phải giữa khung ảnh.
  const parts = game.parts;
  const focusX = parts.reduce((sum, p) => sum + p.x, 0) / Math.max(1, parts.length);
  const focusY = parts.reduce((sum, p) => sum + p.y, 0) / Math.max(1, parts.length);

  return (
    <>
      <div
        ref={fab}
        className={`bowl-fab-wrap fixed z-[35] ${pastDishes ? "" : "max-md:hidden"} ${
          pos ? "" : "bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] right-4 md:bottom-6 md:right-6"
        }`}
        style={pos ? { left: pos.x, top: pos.y } : undefined}
        data-dragging={dragging ? "" : undefined}
      >
        <button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClick={onClick}
          aria-haspopup="dialog"
          aria-label={labels.open}
          title={labels.open}
          className="bowl-fab relative block size-16 touch-none select-none rounded-full bg-ink p-0.5 ring-2 ring-brass-light shadow-lift"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media */}
          <img
            src={game.image.src}
            srcSet={game.image.srcSet}
            sizes={`${SIZE}px`}
            alt=""
            width={game.image.width}
            height={game.image.height}
            decoding="async"
            draggable={false}
            className="pointer-events-none size-full rounded-full object-cover"
            style={{ objectPosition: `${focusX}% ${focusY}%` }}
          />
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label={labels.dismiss}
          title={labels.dismiss}
          className="absolute -left-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-ink text-paper shadow-md ring-1 ring-paper/40 before:absolute before:-inset-2.5 before:content-[''] hover:bg-card"
        >
          <CloseIcon className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      {open && (
        <BowlDialog kicker={kicker} title={title} intro={intro} closeLabel={labels.close} game={game} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

/** Hộp trò chơi: nền tối như "mặt bàn" (ảnh tô chụp trên nền tối), chữ sáng. Cùng cách làm `<dialog>` với OptionSheet. */
function BowlDialog({
  kicker,
  title,
  intro,
  closeLabel,
  game,
  onClose,
}: Omit<Props, "labels"> & { closeLabel: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Mở dạng modal khi gắn vào trang; không gọi close() khi gỡ (xem OptionSheet).
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close(); // bấm nền mờ → đóng
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-ink p-0 text-paper shadow-lift backdrop:bg-ink/60 md:inset-0 md:m-auto md:h-fit md:max-h-[90dvh] md:max-w-3xl md:rounded-2xl"
    >
      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-paper/10 bg-ink px-4 pb-3 pt-4 md:px-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{kicker}</p>
          <h2 id={titleId} className="mt-0.5 font-display text-2xl font-medium leading-tight md:text-3xl">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label={closeLabel}
          className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-paper/70 hover:bg-paper/10 hover:text-paper"
        >
          <CloseIcon />
        </button>
      </header>
      <div className="px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-6">
        <p className="mb-4 leading-relaxed text-paper/75">{intro}</p>
        <BowlGame {...game} />
      </div>
    </dialog>
  );
}
