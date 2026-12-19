"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { track } from "@/lib/analytics";

export type BowlGamePart = {
  id: string;
  /** Vị trí trên ảnh, % (0–100) */
  x: number;
  y: number;
  name: string;
  fact: string;
  item: { href: string; name: string; price: string; soldOut: boolean } | null;
};

export type BowlGameLabels = {
  progress: string;
  part: string;
  next: string;
  prev: string;
  overview: string;
  foundIn: string;
  allFound: string;
  pour: string;
  readyTitle: string;
  readyText: string;
  viewDish: string;
  viewMenu: string;
  replay: string;
  soldOut: string;
  hint: string;
};

type Props = {
  image: { src: string; srcSet?: string; width: number; height: number; alt: string };
  /** `sizes` của ảnh – khung trò chơi rộng ~ cả màn hình điện thoại */
  sizes: string;
  parts: BowlGamePart[];
  finale: { href: string; name: string; price: string } | null;
  menuHref: string;
  labels: BowlGameLabels;
  /** Bản xem thử trong CMS: không ghi sự kiện đo lường, không rung */
  preview?: boolean;
};

/** Phóng to khi xem một phần (lần). */
const ZOOM = 1.9;

/**
 * Trò chơi "Giải phẫu tô phở" (bước 47) – dùng cả ở trang chủ và bản xem thử trong CMS.
 *
 * Chạm chấm sáng → ống kính phóng tới phần đó (camera = `transform` trên một lớp phủ cả khung, tính hoàn toàn bằng CSS từ
 * biến `--fx/--fy/--s`, xem `.bowl-camera` trong globals.css), vòng rọi sáng làm tối phần còn lại, thẻ bên dưới kể
 * về phần đó. Khám phá đủ → nút "Chan nước dùng": nước dùng loang khắp tô + khói bốc, rồi mời xem món.
 * Mọi chuyển động chỉ đổi transform / opacity (chạy trên compositor) và tắt khi người dùng chọn giảm chuyển động.
 */
export function BowlGame({ image, sizes, parts, finale, menuHref, labels, preview = false }: Props) {
  const [picked, setSelected] = useState<number | null>(null);
  const [found, setFound] = useState<ReadonlySet<string>>(() => new Set());
  const [poured, setPoured] = useState(false);
  const [live, setLive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState(0);
  const total = parts.length;
  // Dữ liệu đổi (bản xem thử trong CMS: xoá bớt điểm) → bỏ lựa chọn không còn hợp lệ.
  const selected = picked !== null && picked < total ? picked : null;
  const allFound = found.size >= total;
  const current = selected === null ? null : parts[selected];

  // Chấm sáng chỉ nhấp nháy khi khung đang trên màn hình (không chạy animation vô hạn ngoài tầm mắt).
  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function open(index: number) {
    const part = parts[index];
    if (!part) return;
    setReveal((n) => n + 1);
    setSelected(index);
    setPoured(false);
    if (!found.has(part.id)) {
      setFound((prev) => new Set(prev).add(part.id));
      if (!preview) {
        navigator.vibrate?.(8);
        track("kham-pha-to-pho", { phan: part.name });
      }
    }
  }

  function pour() {
    setReveal((n) => n + 1);
    setSelected(null);
    setPoured(true);
    if (!preview) {
      navigator.vibrate?.([10, 40, 10]);
      track("chan-nuoc-dung");
    }
  }

  function replay() {
    setPoured(false);
    setSelected(null);
    setFound(new Set());
  }

  // Sau khi khách chạm: thẻ kể chuyện nằm dưới tô, trên máy màn hình ngắn dễ bị thanh dưới đáy che →
  // cuộn nhẹ cho thẻ hiện đủ. Thẻ đã nằm trọn trong màn hình thì không cuộn. Bản xem thử trong CMS không cuộn.
  useEffect(() => {
    const card = cardRef.current;
    if (!reveal || preview || !card) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Trong hộp minigame (BowlLauncher): hộp tự cuộn, trang phía sau đứng yên → chỉ cuộn hộp cho thẻ hiện đủ.
    if (root.current?.closest("dialog")) {
      card.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
      return;
    }
    const bottomBar = document.querySelector<HTMLElement>("[data-mobile-bar]")?.getBoundingClientRect().height ?? 0;
    const visibleBottom = window.innerHeight - bottomBar - 12;
    const rect = card.getBoundingClientRect();
    // Không đẩy mép trên của tô ra khỏi màn hình: chỉ cuộn tối đa tới khi tô chạm đỉnh.
    const stageTop = root.current?.getBoundingClientRect().top ?? 0;
    const delta = Math.min(rect.bottom - visibleBottom, stageTop - 8);
    if (delta <= 0) return;
    window.scrollBy({ top: delta, behavior: smooth ? "smooth" : "auto" });
  }, [reveal, preview]);

  useEffect(() => {
    if (selected === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Trong hộp minigame: Esc lúc đang phóng chỉ về cả tô, không đóng hộp (Esc lần nữa mới đóng).
      if (root.current?.closest("dialog")) event.preventDefault();
      setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  // Tâm + bán kính lòng tô (cho nước dùng) suy từ các điểm chạm: chủ quán chỉ cần đặt điểm, không phải vẽ vòng tô.
  const ratio = image.width / image.height;
  const cx = parts.reduce((sum, p) => sum + p.x, 0) / Math.max(1, total) / 100;
  const cy = parts.reduce((sum, p) => sum + p.y, 0) / Math.max(1, total) / 100;
  const spread = Math.max(0.06, ...parts.map((p) => Math.hypot(p.x / 100 - cx, (p.y / 100 - cy) / ratio)));
  const r = Math.min(0.48, spread * 1.3);

  const stageStyle = {
    "--ia": ratio,
    "--fx": current ? current.x / 100 : 0.5,
    "--fy": current ? current.y / 100 : 0.5,
    "--s": current ? ZOOM : 1,
  } as CSSProperties;

  const brothStyle: CSSProperties = {
    left: `${(cx - r) * 100}%`,
    top: `${(cy - r * ratio) * 100}%`,
    width: `${r * 2 * 100}%`,
    height: `${r * 2 * ratio * 100}%`,
  };

  const nextIndex = selected === null ? 0 : (selected + 1) % total;
  const prevIndex = selected === null ? 0 : (selected - 1 + total) % total;

  return (
    <div ref={root} className="bowl-game" data-live={live ? "" : undefined} data-poured={poured ? "" : undefined}>
      {/* Tiến độ: chấm nhỏ cho từng phần */}
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <p className="font-semibold text-paper" aria-live="polite">
          {labels.progress}{" "}
          <span className="tabular-nums text-brass-light">
            {found.size}/{total}
          </span>
        </p>
        <ol className="flex gap-1.5" aria-hidden="true">
          {parts.map((part) => (
            <li
              key={part.id}
              className={`size-2 rounded-full transition-colors duration-300 ${found.has(part.id) ? "bg-brass-light" : "bg-paper/25"}`}
            />
          ))}
        </ol>
      </div>

      <div
        className="bowl-stage relative aspect-square overflow-hidden rounded-lg bg-[#1f1d1c] ring-1 ring-paper/10 [--sa:1] md:aspect-[16/10] md:[--sa:1.6]"
        style={stageStyle}
        data-focus={current ? "" : undefined}
      >
        <div className="bowl-camera absolute inset-0">
          <div className="bowl-photo absolute">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media */}
            <img
              src={image.src}
              srcSet={image.srcSet}
              sizes={sizes}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none object-cover"
            />

            {/* Nước dùng + khói (màn kết) */}
            <div aria-hidden="true" className="bowl-broth absolute rounded-full" style={brothStyle} />
            <div
              aria-hidden="true"
              className="bowl-steam absolute flex -translate-x-1/2 -translate-y-full gap-[3%]"
              style={{ left: `${cx * 100}%`, top: `${(cy - r * ratio * 0.2) * 100}%`, width: `${r * 100}%` }}
            >
              {[0, 1, 2].map((i) => (
                <span key={i} className="bowl-wisp" style={{ "--i": i } as CSSProperties}>
                  <svg viewBox="0 0 20 60" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M10 58c-7-8 7-14 0-24s7-14 0-24" />
                  </svg>
                </span>
              ))}
            </div>

            {/* Vòng rọi sáng: một lớp cỡ bằng ảnh dời tới điểm đang xem, vòng tròn bóng đổ lớn làm tối phần còn lại */}
            <div aria-hidden="true" className="bowl-spot-holder pointer-events-none absolute inset-0">
              <span className="bowl-spotlight absolute left-0 top-0 rounded-full" />
            </div>

            {/* Chạm vào nền khi đang phóng → về cả tô (bàn phím / trình đọc màn hình dùng nút "Xem cả tô" trong thẻ) */}
            {current && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute inset-0 cursor-zoom-out"
                tabIndex={-1}
                aria-hidden="true"
              />
            )}

            {parts.map((part, index) => {
              const isFound = found.has(part.id);
              const isCurrent = selected === index;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => open(index)}
                  aria-pressed={isCurrent}
                  aria-label={`${labels.part}: ${part.name}`}
                  className="bowl-marker absolute"
                  style={{ left: `${part.x}%`, top: `${part.y}%`, "--n": index } as CSSProperties}
                  data-found={isFound ? "" : undefined}
                  data-current={isCurrent ? "" : undefined}
                >
                  <span className="bowl-dot" aria-hidden="true">
                    {isFound ? (
                      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4">
                        <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                  </span>
                  <span className="bowl-tag" aria-hidden="true">
                    {part.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Thẻ kể chuyện – đổi cao khi khách chạm (thay đổi do người dùng chạm không tính là nhảy bố cục) */}
      <div ref={cardRef} className="mt-3" aria-live="polite">
        {poured ? (
          <Card key="ready">
            <p className="font-display text-2xl leading-snug text-paper">{labels.readyTitle}</p>
            <p className="mt-1 text-paper/75">{labels.readyText}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {finale && (
                <Link href={finale.href} className={primaryClass}>
                  {labels.viewDish}: {finale.name} · {finale.price}
                </Link>
              )}
              <Link href={menuHref} className={finale ? secondaryClass : primaryClass}>
                {labels.viewMenu}
              </Link>
              <button type="button" onClick={replay} className={ghostClass}>
                {labels.replay}
              </button>
            </div>
          </Card>
        ) : current && selected !== null ? (
          <Card key={current.id}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">
              {labels.part} {selected + 1}/{total}
            </p>
            <p className="mt-1 font-display text-[1.75rem] leading-tight text-paper">{current.name}</p>
            <p className="mt-1.5 leading-relaxed text-paper/75">{current.fact}</p>
            {current.item && (
              <p className="mt-2 text-sm">
                <span className="text-paper/75">{labels.foundIn}: </span>
                <Link href={current.item.href} className="font-semibold text-brass-light underline-offset-4 hover:underline">
                  {current.item.name} · {current.item.price}
                </Link>
                {current.item.soldOut && (
                  <span className="ml-2 rounded-full bg-paper/10 px-2 py-0.5 text-xs font-semibold text-paper/75">
                    {labels.soldOut}
                  </span>
                )}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {allFound ? (
                <button type="button" onClick={pour} className={`${primaryClass} bowl-pour-cta`}>
                  {labels.pour}
                </button>
              ) : (
                <button type="button" onClick={() => open(nextIndex)} className={primaryClass}>
                  {labels.next}: {parts[nextIndex]?.name}
                </button>
              )}
              {total > 2 && (
                <button type="button" onClick={() => open(prevIndex)} className={ghostClass} aria-label={labels.prev}>
                  ←
                </button>
              )}
              <button type="button" onClick={() => setSelected(null)} className={ghostClass}>
                {labels.overview}
              </button>
            </div>
          </Card>
        ) : allFound ? (
          <Card key="all">
            <p className="font-display text-2xl leading-snug text-paper">{labels.allFound}</p>
            <button type="button" onClick={pour} className={`${primaryClass} bowl-pour-cta mt-4`}>
              {labels.pour}
            </button>
          </Card>
        ) : (
          <p key="hint" className="bowl-card-in flex min-h-12 items-center gap-3 px-1 text-paper/80">
            <span aria-hidden="true" className="bowl-hint-dot" />
            {labels.hint}
          </p>
        )}
      </div>
    </div>
  );
}

const primaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper transition-[background-color,scale] hover:bg-brand-dark active:scale-[0.97]";
const secondaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-sm px-5 font-medium text-paper ring-1 ring-paper/20 transition-colors hover:ring-paper/40";
const ghostClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm px-3 text-sm font-medium text-paper/75 transition-colors hover:bg-paper/5 hover:text-paper";

function Card({ children }: { children: ReactNode }) {
  return <div className="bowl-card-in rounded-lg bg-table p-4 shadow-lift md:p-5">{children}</div>;
}
