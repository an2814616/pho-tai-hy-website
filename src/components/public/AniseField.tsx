"use client";

import { useEffect, useRef } from "react";

/**
 * Hoa hồi trôi lơ lửng trên "mặt bàn" (kiểu nền không trọng lực): trôi chậm, xoay nhẹ, lệch tầng khi cuộn (bông xa trôi
 * chậm hơn), chạm vào nền → sóng đẩy các bông gần dạt ra; máy tính rê chuột → bông dạt nhẹ khỏi con trỏ.
 *
 * - Một `<canvas>` bằng khung màn hình, dính (`sticky`) trong mặt bàn → chi phí không đổi dù trang dài bao nhiêu.
 * - Mỗi bông là một ảnh vẽ sẵn (sprite) → mỗi khung hình chỉ `drawImage` vài chục lần.
 * - Dừng khi tab ẩn / mặt bàn ra khỏi màn hình. Giảm chuyển động hoặc tiết kiệm dữ liệu → không chạy, giữ nền hoa hồi
 *   tĩnh trong CSS (`--anise`). Khi chạy thì thêm class `anise-live` lên mặt bàn để tắt lớp hoa hồi tĩnh.
 */

type Anise = {
  x: number;
  y: number;
  /** Tầng xa–gần 0..1: quyết định cỡ, độ mờ, tốc độ trôi và lệch khi cuộn. */
  depth: number;
  size: number;
  angle: number;
  spin: number;
  /** Vận tốc trôi gốc (px/giây) và phần vận tốc do bị đẩy (tắt dần). */
  driftX: number;
  driftY: number;
  pushX: number;
  pushY: number;
  pushSpin: number;
  phase: number;
  sprite: number;
};

type Wave = { x: number; y: number; age: number };

/** Nét hoa hồi 8 cánh – cùng hình `StarAniseMotif` (icons.tsx), hệ toạ độ 120×120. */
const PETAL = "M60 56c-6-12-7-28 0-42 7 14 6 30 0 42Z";
const SPRITE_PX = 96;
const COLORS = ["#f7f2ea", "#e9c99b"]; // kem giấy, đồng nhạt
const MAX_DPR = 1.5;
const WAVE_SECONDS = 0.9;
const WAVE_RADIUS = 230;
const HOVER_RADIUS = 130;

function makeSprite(color: string, dpr: number): HTMLCanvasElement {
  const px = Math.ceil(SPRITE_PX * dpr);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(px / 120, px / 120);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = ctx.lineJoin = "round";
  const petal = new Path2D(PETAL);
  for (let a = 0; a < 360; a += 45) {
    ctx.save();
    ctx.translate(60, 60);
    ctx.rotate((a * Math.PI) / 180);
    ctx.translate(-60, -60);
    ctx.stroke(petal);
    ctx.beginPath();
    ctx.arc(60, 34, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(60, 60, 4, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function spawn(width: number, height: number): Anise {
  const depth = Math.random();
  const speed = 6 + depth * 10;
  const heading = rand(0, Math.PI * 2);
  return {
    x: rand(0, width),
    y: rand(0, height),
    depth,
    size: 26 + depth * 38,
    angle: rand(0, Math.PI * 2),
    spin: rand(-0.12, 0.12),
    // hơi thiên về bay lên – cảm giác "không trọng lực"
    driftX: Math.cos(heading) * speed,
    driftY: Math.sin(heading) * speed * 0.6 - 4,
    pushX: 0,
    pushY: 0,
    pushSpin: 0,
    phase: rand(0, Math.PI * 2),
    sprite: Math.random() < 0.7 ? 0 : 1,
  };
}

export function AniseField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const table = canvas?.closest<HTMLElement>(".menu-table");
    if (!canvas || !table) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (saveData) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let sprites: HTMLCanvasElement[] = [];
    let field: Anise[] = [];
    const waves: Wave[] = [];
    let pointer: { x: number; y: number } | null = null;
    let lastScroll = window.scrollY;
    let frame = 0;
    let last = 0;
    let visible = false;
    let running = false;

    const resize = () => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      // Thanh địa chỉ trên điện thoại co giãn khi cuộn → chỉ đổi chiều cao thì không rải lại hoa hồi.
      const respawn = Math.abs(nextW - width) > 1;
      width = nextW;
      height = nextH;
      canvas.width = Math.round(width * nextDpr);
      canvas.height = Math.round(height * nextDpr);
      if (nextDpr !== dpr || sprites.length === 0) sprites = COLORS.map((c) => makeSprite(c, nextDpr));
      dpr = nextDpr;
      if (respawn) {
        const count = Math.round(Math.min(30, Math.max(12, (width * height) / 19000)));
        field = Array.from({ length: count }, () => spawn(width, height));
      }
    };

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;

      // Lệch tầng khi cuộn: canvas đứng yên, nội dung trôi qua → bông gần trôi theo nhiều hơn bông xa.
      const scrolled = window.scrollY - lastScroll;
      lastScroll = window.scrollY;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (let i = waves.length - 1; i >= 0; i--) {
        waves[i].age += dt;
        if (waves[i].age > WAVE_SECONDS) waves.splice(i, 1);
      }

      const margin = 70;
      for (const a of field) {
        // Sóng chạm: mặt sóng lan ra, bông nào ở gần mặt sóng thì bị đẩy theo hướng tâm → ngoài.
        for (const w of waves) {
          const dx = a.x - w.x;
          const dy = a.y - w.y;
          const dist = Math.hypot(dx, dy) || 1;
          const front = (w.age / WAVE_SECONDS) * WAVE_RADIUS;
          const near = 1 - Math.abs(dist - front) / 50;
          if (near > 0 && dist < WAVE_RADIUS) {
            const force = near * 520 * dt * (0.5 + a.depth);
            a.pushX += (dx / dist) * force;
            a.pushY += (dy / dist) * force;
            a.pushSpin += (dx > 0 ? 1 : -1) * near * 1.6 * dt;
          }
        }
        if (pointer) {
          const dx = a.x - pointer.x;
          const dy = a.y - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < HOVER_RADIUS) {
            const force = (1 - dist / HOVER_RADIUS) * 180 * dt;
            a.pushX += (dx / dist) * force;
            a.pushY += (dy / dist) * force;
          }
        }
        // Lực đẩy tắt dần (~1 giây) → bông trôi lại nhịp cũ.
        const damp = Math.exp(-dt * 2.2);
        a.pushX *= damp;
        a.pushY *= damp;
        a.pushSpin *= damp;

        const wobble = Math.sin(now / 1000 + a.phase) * 4;
        a.x += (a.driftX + a.pushX + wobble) * dt;
        a.y += (a.driftY + a.pushY) * dt - scrolled * (0.15 + a.depth * 0.35);
        a.angle += (a.spin + a.pushSpin) * dt;

        if (a.x < -margin) a.x += width + margin * 2;
        else if (a.x > width + margin) a.x -= width + margin * 2;
        if (a.y < -margin) a.y += height + margin * 2;
        else if (a.y > height + margin) a.y -= height + margin * 2;

        ctx.globalAlpha = 0.06 + a.depth * 0.09;
        ctx.setTransform(dpr, 0, 0, dpr, a.x * dpr, a.y * dpr);
        ctx.rotate(a.angle);
        ctx.drawImage(sprites[a.sprite], -a.size / 2, -a.size / 2, a.size, a.size);
      }

      // Vòng sóng mờ tại chỗ chạm – phản hồi cho biết nền "có sống".
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = COLORS[1];
      ctx.lineWidth = 1.5;
      for (const w of waves) {
        const t = w.age / WAVE_SECONDS;
        ctx.globalAlpha = 0.22 * (1 - t);
        ctx.beginPath();
        ctx.arc(w.x, w.y, t * WAVE_RADIUS * 0.8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const start = () => {
      if (running || !visible || document.hidden || reduce.matches) return;
      running = true;
      last = 0;
      lastScroll = window.scrollY;
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };
    const sync = () => {
      const live = !reduce.matches;
      table.classList.toggle("anise-live", live);
      canvas.hidden = !live;
      if (live) start();
      else stop();
    };

    // Chạm vào nền (không phải tờ thực đơn, nút hay link) → sóng.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!running || !target || !table.contains(target)) return;
      if (target.closest(".menu-sheet, a, button, input, select, textarea, summary, label, [role='button']")) return;
      waves.push({ x: event.clientX, y: event.clientY, age: 0 });
      if (waves.length > 4) waves.shift();
    };
    const onPointerMove = (event: PointerEvent) => {
      pointer = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    };
    const onPointerLeave = () => (pointer = null);
    const onVisibility = () => (document.hidden ? stop() : start());

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });

    resize();
    sync();
    observer.observe(table);
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", sync);

    return () => {
      stop();
      observer.disconnect();
      table.classList.remove("anise-live");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  return (
    // Lớp bọc trải hết mặt bàn; canvas bên trong dính đỉnh màn hình nên luôn chỉ to bằng khung nhìn.
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
      <canvas ref={canvasRef} hidden className="sticky top-0 block h-screen w-full" />
    </div>
  );
}
