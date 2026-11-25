/*
  «Живая клетка» помощника — кнопка в правом нижнем углу.
  Рисуется на <canvas data-ai-cell> внутри кнопки [data-messenger-toggle]:
  — оболочка: полупрозрачная мембрана с бликом и бирюзовой каймой, края чуть «дышат»;
  — цитоплазма: мягкие пятна фирменных цветов медленно переливаются внутри;
  — ядро: градиент песочный → коралловый → бирюзовый, внутри и вокруг — рой
    маленьких четырёхконечных звёздочек; рядом плавают органеллы.
  Поведение: тянется к курсору, при наведении ярче и быстрее, раз в несколько секунд
  делает «жест» (вдох оболочки, вспышка звёзд, вытягивание ядра);
  при открытом меню внутренности бледнеют, в центре — крестик (svg-иконка поверх).
  Фирменные цвета — из логотипа. Без анимации (prefers-reduced-motion) — один статичный кадр.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const TEAL = [42, 170, 184];
const CORAL = [252, 124, 98];
const AMBER = [252, 196, 124];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const rand = (a, b) => a + Math.random() * (b - a);

export function initAiCell() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const canvas = $("[data-ai-cell]", toggle || document);
  if (!toggle || !root || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let W = 0, H = 0, R = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = canvas.clientWidth || 84;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = H = size;
    R = size * 0.4;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  // --- содержимое клетки (координаты в долях радиуса R)
  const palette = [TEAL, CORAL, AMBER];
  const stars = Array.from({ length: 30 }, (_, i) => {
    const inNucleus = i < 14;
    return {
      inNucleus,
      a: rand(0, Math.PI * 2), // угол на орбите
      d: inNucleus ? rand(0.05, 0.32) : rand(0.45, 0.8), // расстояние от центра ядра / клетки
      sp: rand(0.15, 0.45) * (Math.random() < 0.5 ? -1 : 1), // скорость
      s: inNucleus ? rand(0.035, 0.07) : rand(0.03, 0.06), // размер
      c: inNucleus ? (Math.random() < 0.5 ? [255, 255, 255] : AMBER) : palette[i % 3],
      p: rand(0, Math.PI * 2),
    };
  });
  const organelles = Array.from({ length: 4 }, (_, i) => ({
    a: (i / 4) * Math.PI * 2 + rand(-0.3, 0.3),
    d: rand(0.55, 0.72),
    sp: rand(0.05, 0.12),
    rot: rand(0, Math.PI),
    c: [TEAL, AMBER, CORAL, TEAL][i],
    len: rand(0.14, 0.2),
  }));
  const blobs = [
    { c: TEAL, a: 0, sp: 0.23, d: 0.35 },
    { c: AMBER, a: 2.1, sp: -0.19, d: 0.4 },
    { c: CORAL, a: 4.2, sp: 0.15, d: 0.3 },
  ];

  // --- состояние
  let hover = 0, hoverT = 0, open = 0, openT = 0;
  const lean = { x: 0, y: 0 }, leanT = { x: 0, y: 0 };
  let gesture = null;
  let nextGesture = performance.now() + 3500;

  toggle.addEventListener("pointerenter", () => { hoverT = 1; });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    const k = d < 360 ? 1 - d / 360 : 0;
    leanT.x = d ? (dx / d) * k : 0;
    leanT.y = d ? (dy / d) * k : 0;
  }, { passive: true });
  new MutationObserver(() => { openT = root.classList.contains("is-open") ? 1 : 0; })
    .observe(root, { attributes: true, attributeFilter: ["class"] });

  // --- рисование
  function star(x, y, s, rot) {
    // четырёхконечная звезда со скруглёнными концами
    const k = 0.16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * k, -s * k, s * k, -s * k, s, 0);
    ctx.bezierCurveTo(s * k, s * k, s * k, s * k, 0, s);
    ctx.bezierCurveTo(-s * k, s * k, -s * k, s * k, -s, 0);
    ctx.bezierCurveTo(-s * k, -s * k, -s * k, -s * k, 0, -s);
    ctx.closePath();
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = s * 0.25;
    ctx.stroke();
    ctx.restore();
  }

  function wobblyPath(cx, cy, r, t, amp, seed) {
    ctx.beginPath();
    const n = 72;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (1
        + amp * Math.sin(3 * a + t * 0.9 + seed)
        + amp * 0.6 * Math.sin(5 * a - t * 1.3 + seed * 2)
        + amp * 0.4 * Math.sin(2 * a + t * 0.5));
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  function draw(now) {
    const t = now / 1000;
    hover += (hoverT - hover) * 0.1;
    open += (openT - open) * 0.12;
    lean.x += (leanT.x - lean.x) * 0.06;
    lean.y += (leanT.y - lean.y) * 0.06;

    // жесты
    if (!gesture && !openT && now > nextGesture) {
      gesture = { kind: ["breath", "sparkle", "stretch"][Math.floor(Math.random() * 3)], t0: now };
      nextGesture = now + 6500 + Math.random() * 5000;
    }
    let breath = 0, sparkle = 0, stretch = 0;
    if (gesture) {
      const g = (now - gesture.t0) / 1000;
      const dur = gesture.kind === "stretch" ? 1.8 : 1.1;
      const k = Math.sin(Math.min(1, g / dur) * Math.PI);
      if (gesture.kind === "breath") breath = k;
      if (gesture.kind === "sparkle") sparkle = k;
      if (gesture.kind === "stretch") stretch = k;
      if (g > dur) gesture = null;
    }

    const speed = 1 + hover * 0.8;
    const cx = W / 2, cy = H / 2;
    const Rm = R * (1 + 0.035 * Math.sin(t * 1.4) + breath * 0.06 + hover * 0.04);
    const inner = 1 - open * 0.65; // насыщенность содержимого

    ctx.clearRect(0, 0, W, H);

    // мягкое свечение вокруг клетки
    const glow = ctx.createRadialGradient(cx, cy, Rm * 0.8, cx, cy, Rm * 1.25);
    glow.addColorStop(0, rgba(TEAL, 0.16 + hover * 0.1));
    glow.addColorStop(1, rgba(TEAL, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // оболочка (мембрана)
    wobblyPath(cx, cy, Rm, t * speed, 0.014, 0);
    const body = ctx.createRadialGradient(cx - Rm * 0.35, cy - Rm * 0.4, Rm * 0.1, cx, cy, Rm * 1.05);
    body.addColorStop(0, "rgba(255,255,255,0.96)");
    body.addColorStop(0.6, "rgba(236,248,249,0.86)");
    body.addColorStop(1, rgba(TEAL, 0.32));
    ctx.fillStyle = body;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // цитоплазма: мягкие цветные пятна
    blobs.forEach((b) => {
      const a = b.a + t * b.sp * speed;
      const x = cx + Math.cos(a) * Rm * b.d, y = cy + Math.sin(a) * Rm * b.d;
      const g = ctx.createRadialGradient(x, y, 0, x, y, Rm * 0.75);
      g.addColorStop(0, rgba(b.c, 0.3 * inner));
      g.addColorStop(1, rgba(b.c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });

    // органеллы — маленькие «капсулы»
    organelles.forEach((o) => {
      const a = o.a + t * o.sp * speed;
      const x = cx + Math.cos(a) * Rm * o.d, y = cy + Math.sin(a) * Rm * o.d;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(o.rot + t * 0.3);
      ctx.beginPath();
      ctx.ellipse(0, 0, Rm * o.len, Rm * o.len * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(o.c, 0.28 * inner);
      ctx.strokeStyle = rgba(o.c, 0.65 * inner);
      ctx.lineWidth = 0.8;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // ядро
    const nx = cx + Rm * (0.06 + lean.x * 0.14) + Math.sin(t * 0.6) * Rm * 0.04;
    const ny = cy + Rm * (0.04 + lean.y * 0.14) + Math.cos(t * 0.5) * Rm * 0.04;
    const Rn = Rm * (0.42 + hover * 0.04 + breath * 0.03);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.scale(1 + stretch * 0.16, 1 - stretch * 0.1);
    wobblyPath(0, 0, Rn, t * speed * 1.3, 0.04, 1.7);
    const core = ctx.createRadialGradient(-Rn * 0.25, -Rn * 0.3, Rn * 0.05, 0, 0, Rn);
    core.addColorStop(0, rgba(AMBER, 0.95 * inner + 0.05));
    core.addColorStop(0.5, rgba(CORAL, 0.85 * inner + 0.05));
    core.addColorStop(1, rgba(TEAL, 0.8 * inner + 0.05));
    ctx.fillStyle = core;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * inner})`;
    ctx.stroke();
    // ядрышко
    const nl = ctx.createRadialGradient(Rn * 0.15, Rn * 0.12, 0, Rn * 0.15, Rn * 0.12, Rn * 0.38);
    nl.addColorStop(0, rgba(CORAL, 0.75 * inner));
    nl.addColorStop(1, rgba(CORAL, 0));
    ctx.fillStyle = nl;
    ctx.beginPath();
    ctx.arc(Rn * 0.15, Rn * 0.12, Rn * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // рой звёздочек: в ядре и вокруг
    stars.forEach((s) => {
      const a = s.a + t * s.sp * speed;
      const ox = s.inNucleus ? nx : cx, oy = s.inNucleus ? ny : cy;
      const dist = (s.inNucleus ? Rn / 0.42 : Rm) * s.d * (1 + Math.sin(t * 0.8 + s.p) * 0.06);
      const x = ox + Math.cos(a) * dist, y = oy + Math.sin(a) * dist;
      const tw = 0.55 + 0.45 * Math.sin(t * 2.3 * speed + s.p) + sparkle * 0.6;
      const size = Rm * s.s * (0.8 + tw * 0.5 + sparkle * 0.5);
      const alpha = Math.min(1, 0.35 + tw * 0.6) * inner;
      ctx.fillStyle = rgba(s.c, alpha);
      ctx.strokeStyle = rgba(s.c, alpha);
      star(x, y, size, a * 0.5 + t * 0.4);
    });

    ctx.restore(); // конец обрезки по мембране

    // кайма мембраны и блик
    wobblyPath(cx, cy, Rm, t * speed, 0.014, 0);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = rgba(TEAL, 0.55 + hover * 0.2);
    ctx.stroke();
    wobblyPath(cx, cy, Rm * 0.93, t * speed, 0.014, 0.4);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.stroke();

    const hl = ctx.createRadialGradient(cx - Rm * 0.42, cy - Rm * 0.48, 0, cx - Rm * 0.42, cy - Rm * 0.48, Rm * 0.42);
    hl.addColorStop(0, "rgba(255,255,255,0.9)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.ellipse(cx - Rm * 0.42, cy - Rm * 0.48, Rm * 0.42, Rm * 0.26, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (reducedMotion.matches) {
    draw(0);
    return;
  }
  const loop = (now) => {
    draw(now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
