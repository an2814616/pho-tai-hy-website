"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightIcon } from "../icons";

export type SpaceSlide = {
  src: string;
  srcSet: string;
  /** Bản nhỏ nhất – ảnh thu nhỏ và quầng sáng phía sau khung. */
  thumb: string;
  alt: string;
  width: number;
  height: number;
  caption: string | null;
  /** Có = ảnh là một món: hiện giá, mô tả và nút sang trang món. */
  dish?: { href: string; price: string; note: string | null };
};

type Labels = { title: string; kicker: string; prev: string; next: string; pause: string; play: string; photo: string; open?: string };

/** Khung máy tính: dải ảnh rộng hết bề ngang / danh sách món bên cạnh. Điện thoại khai 62vw để màn 3x lấy bản 800 (xem PHONE_FULL_WIDTH). */
const SIZES = { strip: "(min-width: 768px) 1100px, 62vw", list: "(min-width: 768px) 660px, 62vw" };
const SWIPE_PX = 40;

/** Tải + giải mã xong mới đổi ảnh → không bao giờ chuyển sang khung trống khi mạng chậm. */
function preload(slide: SpaceSlide, sizes: string): Promise<void> {
  const image = new Image();
  image.sizes = sizes;
  image.srcset = slide.srcSet;
  image.src = slide.src;
  return image.decode().catch(() => undefined);
}

/**
 * Dãy ảnh tự chạy của trang chủ, hai kiểu: `strip` = Không gian quán (khung rộng + dải ảnh nhỏ),
 * `list` = Món nên thử (khung ảnh món + danh sách món kèm giá bên cạnh / bên dưới).
 * - Thanh tiến độ của ảnh đang xem là một CSS animation; chạy hết (`animationend`) thì sang ảnh kế. Dừng = dừng animation,
 *   nên ảnh chỉ chạy khi khung đang nằm trên màn hình và khách chưa bấm tạm dừng.
 * - Máy bật "giảm chuyển động": CSS tắt animation → không tự chuyển, khách vuốt / chạm ảnh nhỏ.
 * - Các khối `data-rise` hiện dần khi lướt tới (IntersectionObserver – chạy cả trên iPhone đời cũ). Không có JS → hiện đủ.
 * - Chỉ tải ảnh đang xem và ảnh kế tiếp.
 */
export function SpaceShowcase({
  id,
  layout = "strip",
  slides,
  labels,
  children,
}: {
  /** id của tiêu đề (BowlLauncher tìm phần món qua id "signature"). */
  id: string;
  layout?: "strip" | "list";
  slides: SpaceSlide[];
  labels: Labels;
  children?: ReactNode;
}) {
  const list = layout === "list";
  const sizes = SIZES[layout];
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLUListElement>(null);
  const request = useRef(0);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);
  const [{ index, prev }, setView] = useState<{ index: number; prev: number | null }>({ index: 0, prev: null });
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const many = count > 1;
  const playing = many && inView && !paused;

  const goTo = useCallback(
    async (target: number) => {
      const next = (target + count) % count;
      const id = ++request.current;
      await preload(slides[next], sizes);
      if (id !== request.current) return; // khách đã chọn ảnh khác trong lúc chờ
      setView((view) => (view.index === next ? view : { index: next, prev: view.index }));
    },
    [count, slides, sizes],
  );

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    if (!section || !frame) return;
    section.dataset.armed = "true";
    const rise = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.seen = "true";
          rise.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    section.querySelectorAll("[data-rise]").forEach((element) => rise.observe(element));
    const visible = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    visible.observe(frame);
    return () => {
      rise.disconnect();
      visible.disconnect();
    };
  }, []);

  // Tải trước ảnh kế tiếp khi khách đang xem phần này.
  useEffect(() => {
    if (many && inView) void preload(slides[(index + 1) % count], sizes);
  }, [many, inView, index, count, slides, sizes]);

  // Giữ ảnh nhỏ đang chọn ở giữa dải – chỉ cuộn dải, không cuộn trang.
  useEffect(() => {
    const strip = thumbsRef.current;
    const item = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !item) return;
    strip.scrollTo({ left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);

  const current = slides[index];
  const round =
    "flex size-11 items-center justify-center rounded-full bg-ink/55 text-paper ring-1 ring-paper/25 backdrop-blur-sm transition-colors hover:bg-ink/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

  return (
    <section ref={sectionRef} aria-labelledby={id} data-space={layout} className="space-show relative px-2 text-paper md:px-0">
      <header data-rise="head" className="mb-5 text-center md:mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{labels.kicker}</p>
        <h2 id={id} className="mt-2 font-display text-4xl font-medium leading-tight tracking-tight md:text-6xl">
          {labels.title}
        </h2>
        <span aria-hidden="true" className="space-rule mx-auto mt-4 block h-px w-28 bg-brass-light/80 md:w-44" />
      </header>

      <div className={list ? "md:grid md:grid-cols-12 md:gap-8" : undefined}>
      <div className={`relative ${list ? "md:col-span-7" : ""}`}>
        {/* Quầng sáng lấy màu từ chính ảnh đang xem (máy tính – điện thoại bỏ qua cho nhẹ máy). */}
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn */}
        <img
          key={current.thumb}
          src={current.thumb}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="space-glow pointer-events-none absolute inset-0 hidden h-full w-full scale-105 object-cover opacity-45 blur-3xl md:block"
        />
        <div
          ref={frameRef}
          data-rise="frame"
          data-playing={playing}
          role="group"
          aria-roledescription="carousel"
          aria-label={labels.title}
          className={`space-frame relative aspect-[4/3] touch-pan-y select-none overflow-hidden rounded-xl bg-ink shadow-lift ring-1 ring-brass-light/30 ${
            list ? "" : "md:aspect-video"
          }`}
          onPointerDown={(event) => {
            swipeFrom.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={(event) => {
            const from = swipeFrom.current;
            swipeFrom.current = null;
            if (!many || !from) return;
            const dx = event.clientX - from.x;
            if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - from.y)) void goTo(index + (dx < 0 ? 1 : -1));
          }}
          onPointerCancel={() => {
            swipeFrom.current = null;
          }}
        >
          {slides.map((slide, i) => {
            const state = i === index ? "active" : i === prev ? "prev" : null;
            if (!state) return null;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
              <img
                key={slide.src}
                src={slide.src}
                srcSet={slide.srcSet}
                sizes={sizes}
                alt={state === "active" ? slide.alt : ""}
                aria-hidden={state === "prev" || undefined}
                width={slide.width}
                height={slide.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                data-state={state}
                data-first={prev === null || undefined}
                data-drift={i % 2 ? "b" : "a"}
                className="space-slide absolute inset-0 h-full w-full object-cover"
              />
            );
          })}

          {(current.caption || many) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink/85 via-ink/45 to-transparent px-4 pb-4 pt-16 md:px-8 md:pb-7">
              {current.caption && (
                <div key={index} className="space-caption flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-2xl font-medium leading-snug md:text-4xl">{current.caption}</p>
                    {current.dish && <p className="mt-0.5 text-lg font-semibold tabular-nums text-brass-light md:text-2xl">{current.dish.price}</p>}
                  </div>
                  {current.dish && (
                    <Link
                      href={current.dish.href}
                      draggable={false}
                      className="pointer-events-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-brand px-4 text-sm font-medium text-paper shadow-lift transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper md:px-5 md:text-base"
                    >
                      {labels.open}
                      <ArrowRightIcon width={16} height={16} />
                    </Link>
                  )}
                </div>
              )}
              {many && (
                <div aria-hidden="true" className="mt-3 flex gap-1.5">
                  {slides.map((slide, i) => (
                    <span key={slide.src} className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/30">
                      {i < index && <span className="block h-full bg-brass-light" />}
                      {i === index && (
                        <span key={index} className="space-progress block h-full bg-brass-light" onAnimationEnd={() => void goTo(index + 1)} />
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {many && (
            <>
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? labels.play : labels.pause}
                className={`${round} absolute right-3 top-3 z-20 motion-reduce:hidden md:right-5 md:top-5`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width={18} height={18} fill="currentColor">
                  {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
                </svg>
              </button>
              <button type="button" onClick={() => void goTo(index - 1)} aria-label={labels.prev} className={`${round} absolute left-5 top-1/2 z-20 -translate-y-1/2 ${list ? "hidden" : "max-md:hidden"}`}>
                <span aria-hidden="true" className="text-2xl leading-none">‹</span>
              </button>
              <button type="button" onClick={() => void goTo(index + 1)} aria-label={labels.next} className={`${round} absolute right-5 top-1/2 z-20 -translate-y-1/2 ${list ? "hidden" : "max-md:hidden"}`}>
                <span aria-hidden="true" className="text-2xl leading-none">›</span>
              </button>
            </>
          )}
        </div>
      </div>

      {list && (
        <ul ref={thumbsRef} data-rise="thumbs" className="relative mt-4 flex flex-col gap-2 md:col-span-5 md:mt-0 md:justify-between md:gap-3">
          {slides.map((slide, i) => (
            <li key={slide.src} className="space-thumb md:flex-1" style={{ transitionDelay: `${i * 90}ms` }}>
              <button
                type="button"
                onClick={() => void goTo(i)}
                aria-current={i === index || undefined}
                className={`flex h-full w-full items-center gap-4 rounded-xl p-2.5 text-left ring-1 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper md:p-3 ${
                  i === index ? "bg-paper/10 ring-brass-light/70" : "bg-paper/[0.04] ring-paper/10 hover:bg-paper/10"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn */}
                <img src={slide.thumb} alt="" loading="lazy" decoding="async" draggable={false} className="size-16 shrink-0 rounded-lg object-cover md:size-20" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-medium leading-snug md:text-2xl">{slide.caption}</span>
                  {slide.dish?.note && <span className="mt-0.5 line-clamp-1 text-sm text-paper/70">{slide.dish.note}</span>}
                </span>
                <span className="shrink-0 pr-1 font-semibold tabular-nums text-brass-light md:text-lg">{slide.dish?.price}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      </div>

      {!list && many && (
        <ul
          ref={thumbsRef}
          data-rise="thumbs"
          className="relative -mx-2 mt-3 flex gap-2.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] md:mx-0 md:mt-5 md:gap-3 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <li key={slide.src} className="space-thumb shrink-0 first:ml-auto last:mr-auto" style={{ transitionDelay: `${i * 70}ms` }}>
              <button
                type="button"
                onClick={() => void goTo(i)}
                aria-label={`${labels.photo} ${i + 1}${slide.caption ? `: ${slide.caption}` : ""}`}
                aria-current={i === index || undefined}
                className={`block h-14 w-20 overflow-hidden rounded-md ring-2 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper md:h-18 md:w-26 ${
                  i === index ? "opacity-100 ring-brass-light" : "opacity-55 ring-transparent hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã nén sẵn */}
                <img src={slide.thumb} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {children && (
        <div data-rise="foot" className="mt-6 text-center md:mt-9">
          {children}
        </div>
      )}
    </section>
  );
}
