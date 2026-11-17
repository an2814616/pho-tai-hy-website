"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pick, ui, type Lang } from "@/lib/i18n";
import { mediaDefaultSrc, mediaSrcSet, PHONE_FULL_WIDTH, type MediaImage } from "@/lib/media";
import { ArrowRightIcon } from "../icons";

// Khách thường lướt xuống thực đơn rất nhanh → mỗi ảnh chỉ đứng 3 giây để kịp thấy vài ảnh.
const INTERVAL_MS = 3000;

/**
 * Trang đã tải xong (sự kiện `load`) → lúc này mới tải sẵn các ảnh sau, không tranh băng thông với ảnh đầu (LCP).
 * Nhờ vậy khi trượt sang, ảnh đã có sẵn – không còn ô trống / ảnh hiện dần.
 */
function usePageLoaded(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("load", onChange);
      return () => window.removeEventListener("load", onChange);
    },
    () => document.readyState === "complete",
    () => false,
  );
}

/** Khách bật "giảm chuyển động" → không tự chuyển ảnh, cuộn không trượt mượt. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Tab đang hiện (ẩn tab → dừng tự chuyển). */
function usePageVisible(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      document.addEventListener("visibilitychange", onChange);
      return () => document.removeEventListener("visibilitychange", onChange);
    },
    () => document.visibilityState === "visible",
    () => true,
  );
}

const roundButton =
  "pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink/55 text-paper backdrop-blur-sm transition-colors hover:bg-ink/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

/**
 * Chuỗi ảnh trang chủ (≥ 2 ảnh; 1 ảnh thì HomeView dùng <img> thường, không tải JS này).
 * - Điện thoại: khung 16:10 phía trên khối chữ, vuốt ngang (scroll-snap của trình duyệt), nút ‹ › hai bên, chấm dưới.
 * - Desktop: tràn viền phía sau lớp mực + chữ (giống ảnh đơn); nút ‹ ●●● › góc dưới phải.
 * - Tự chuyển mỗi 3 giây, quay vòng. Dừng hẳn khi khách tự bấm / vuốt hoặc bấm nút dừng; tạm dừng khi rê chuột
 *   lên nút, khi tab bị ẩn; không tự chuyển nếu khách bật giảm chuyển động.
 * - Ảnh 1 tải ngay (LCP, fetchPriority high, bản nhẹ trên điện thoại); các ảnh sau bản nét, `lazy` cho tới khi
 *   trang tải xong rồi mới tải sẵn ngầm.
 */
export function HeroCarousel({ images, alt, lang }: { images: MediaImage[]; alt: string; lang: Lang }) {
  const t = ui[lang];
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovering, setHovering] = useState(false);
  const reducedMotion = useReducedMotion();
  const visible = usePageVisible();
  const pageLoaded = usePageLoaded();
  const count = images.length;

  const goTo = useCallback(
    (target: number) => {
      const el = scroller.current;
      if (!el) return;
      const next = (target + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [count, reducedMotion],
  );

  // Hẹn giờ đặt lại sau mỗi lần đổi ảnh (kể cả khi khách vuốt) → luôn đủ 3 giây mỗi ảnh.
  useEffect(() => {
    if (!playing || hovering || reducedMotion || !visible) return;
    const timer = window.setTimeout(() => goTo(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, playing, hovering, reducedMotion, visible, goTo]);

  const onScroll = () => {
    const el = scroller.current;
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  /** Khách tự điều khiển → dừng tự chuyển (bấm nút ▶ để chạy lại). */
  const manual = (target: number) => {
    setPlaying(false);
    goTo(target);
  };

  const pauseLabel = playing ? t.slidePause : t.slidePlay;

  const dots = (
    <div className="pointer-events-auto flex items-center">
      {images.map((image, i) => (
        <button
          key={image.storageKey}
          type="button"
          onClick={() => manual(i)}
          aria-label={`${t.slideGoTo} ${i + 1} / ${count}`}
          aria-current={i === index ? "true" : undefined}
          className="flex h-8 w-6 items-center justify-center"
        >
          <span
            className={`block h-2 rounded-full transition-all ${i === index ? "w-5 bg-paper" : "w-2 bg-paper/55"}`}
          />
        </button>
      ))}
    </div>
  );

  // Khách bật giảm chuyển động → không bao giờ tự chuyển → không cần nút dừng.
  const pauseButton = reducedMotion ? null : (
    <button
      type="button"
      onClick={() => setPlaying((value) => !value)}
      aria-label={pauseLabel}
      title={pauseLabel}
      className={roundButton}
    >
      {playing ? (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          <rect x="2.5" y="2" width="3" height="10" rx="0.5" />
          <rect x="8.5" y="2" width="3" height="10" rx="0.5" />
        </svg>
      ) : (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          <path d="M4 2.2v9.6a.5.5 0 0 0 .76.43l7.6-4.8a.5.5 0 0 0 0-.86l-7.6-4.8A.5.5 0 0 0 4 2.2Z" />
        </svg>
      )}
    </button>
  );

  const prevButton = (
    <button type="button" onClick={() => manual(index - 1)} aria-label={t.slidePrev} className={roundButton}>
      <ArrowRightIcon width={18} height={18} className="rotate-180" />
    </button>
  );
  const nextButton = (
    <button type="button" onClick={() => manual(index + 1)} aria-label={t.slideNext} className={roundButton}>
      <ArrowRightIcon width={18} height={18} />
    </button>
  );

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={t.heroGallery}
        className="relative md:absolute md:inset-0 md:-z-20"
      >
        <div
          ref={scroller}
          onScroll={onScroll}
          onPointerDown={(event) => event.pointerType === "touch" && setPlaying(false)}
          className="flex aspect-[16/10] w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:aspect-auto md:h-full [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, i) => (
            <div
              key={image.storageKey}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              className="h-full w-full shrink-0 snap-start snap-always"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media */}
              <img
                src={mediaDefaultSrc(image)}
                srcSet={mediaSrcSet(image)}
                // Ảnh đầu: bản nhẹ trên điện thoại để trang mở nhanh. Ảnh sau: tải sẵn ngầm nên lấy bản nét (100vw).
                sizes={i === 0 ? `(min-width: 768px) 100vw, ${PHONE_FULL_WIDTH}` : "100vw"}
                alt={pick(image.altVi, image.altEn, lang) || alt}
                width={image.width}
                height={image.height}
                fetchPriority={i === 0 ? "high" : "low"}
                loading={i === 0 || pageLoaded ? undefined : "lazy"}
                draggable={false}
                className="block h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        {/* Điện thoại: nút nằm trên ảnh (khối này không bị đẩy ra sau như desktop). */}
        <div className="pointer-events-none absolute inset-0 md:hidden">
          <div className="absolute inset-y-0 left-2 flex items-center">{prevButton}</div>
          <div className="absolute inset-y-0 right-2 flex items-center">{nextButton}</div>
          <div className="absolute right-2 top-2">{pauseButton}</div>
          <div className="absolute inset-x-0 bottom-1 flex justify-center">{dots}</div>
        </div>
      </div>

      {/* Desktop: ảnh nằm sau lớp mực (-z) nên nút phải ở ngoài, góc dưới phải, dưới khối chữ. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden md:block"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 px-6 pb-6">
          {pauseButton}
          {prevButton}
          {dots}
          {nextButton}
        </div>
      </div>
    </>
  );
}
