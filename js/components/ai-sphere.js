/*
  «Живая сфера» помощника — кнопка в правом нижнем углу.
  Стеклянный шар, внутри — мягкие объёмные шарики светлых фирменных цветов (бирюзовые
  и тёплые поровну; на бирюзовых — «цифровая» сетка мелких белых точек),
  которые плавают в трёх измерениях с физикой:
  — шарики отталкиваются друг от друга и от стенок, слегка тянутся к центру,
    дальние и ближние размыты (глубина резкости), средние — чёткие;
  — шар «дышит» (оболочка мягко пульсирует, шарики плавают);
  — реагирует на курсор: шарики тянутся к нему, при наведении — оживляются и разбегаются;
  — раз в 2–3 минуты «напоминает о себе»: встряска шариков, пульс оболочки
    и подсказка рядом ([data-ai-hint]);
  — при открытом меню шарики собираются в центр и бледнеют, в центре — крестик (svg поверх).
  Рисуется на <canvas data-ai-sphere> внутри кнопки [data-messenger-toggle].
  prefers-reduced-motion — статичный кадр, без напоминаний.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

// цвета: [основной, светлый, тёмный]
// светлая палитра: бирюзовые и тёплые поровну; [основной, светлый, тёмный]
const TEAL = [[110, 206, 214], [200, 240, 243], [62, 170, 182]];
const AQUA = [[150, 224, 228], [222, 247, 248], [96, 192, 200]];
const MINT = [[168, 230, 222], [230, 250, 246], [112, 196, 186]];
const CORAL = [[255, 160, 138], [255, 214, 202], [242, 120, 96]];
const PEACH = [[255, 190, 160], [255, 228, 212], [246, 152, 118]];
const AMBER = [[255, 212, 140], [255, 238, 204], [244, 176, 90]];
const SUN = [[255, 226, 150], [255, 244, 214], [246, 196, 96]];
const DIGITAL = new Set([TEAL, AQUA, MINT]); // на этих шариках — сетка белых точек
const COLORS = [TEAL, PEACH, AQUA, AMBER, CORAL, TEAL, SUN, MINT, PEACH, AQUA, AMBER, TEAL, CORAL];

const REMIND_MIN = 120000; // 2 мин
const REMIND_MAX = 180000; // 3 мин
const FIRST_REMIND = 45000; // первое напоминание — через 45 с после загрузки

const rnd = (a, b) => a + Math.random() * (b - a);
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function initAiSphere() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const canvas = $("[data-ai-sphere]", toggle || document);
  const hint = $("[data-ai-hint]", root || document);
  if (!toggle || !root || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let S = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    S = Math.round((canvas.clientWidth || 84) * dpr);
    canvas.width = canvas.height = S;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  // шарики: координаты в долях радиуса сферы (−1…1), z — глубина
  const balls = Array.from({ length: 13 }, (_, i) => {
    const a = rnd(0, Math.PI * 2), d = rnd(0, 0.55);
    return {
      x: Math.cos(a) * d, y: Math.sin(a) * d, z: rnd(-0.6, 0.6),
      vx: rnd(-0.1, 0.1), vy: rnd(-0.1, 0.1), vz: rnd(-0.1, 0.1),
      r: i < 5 ? rnd(0.24, 0.32) : rnd(0.13, 0.2),
      col: COLORS[i],
      digital: DIGITAL.has(COLORS[i]),
      seed: rnd(0, 100),
    };
  });

  // --- состояние
  let hover = 0, hoverT = 0, open = 0, openT = 0;
  const mouse = { x: 0, y: 0, k: 0 }; // направление на курсор и близость (0…1)
  let pulse = 0; // пульс оболочки (жест / напоминание)

  toggle.addEventListener("pointerenter", () => { hoverT = 1; kick(0.6); });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    mouse.k = d < 420 ? 1 - d / 420 : 0;
    mouse.x = d ? dx / d : 0;
    mouse.y = d ? dy / d : 0;
  }, { passive: true });
  toggle.addEventListener("pointerdown", () => { pulse = 1; kick(1); });
  new MutationObserver(() => {
    openT = root.classList.contains("is-open") ? 1 : 0;
    if (openT) hideHint();
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  function kick(power) {
    balls.forEach((b) => {
      b.vx += rnd(-1, 1) * power;
      b.vy += rnd(-1, 1) * power;
      b.vz += rnd(-1, 1) * power * 0.6;
    });
  }

  // --- напоминание раз в 2–3 минуты
  let hintTimer = 0;
  function hideHint() {
    hint?.classList.remove("is-visible");
    clearTimeout(hintTimer);
  }
  function remind() {
    if (!openT && !document.hidden) {
      pulse = 1;
      kick(1.4);
      if (hint) {
        hint.classList.add("is-visible");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(hideHint, 5000);
      }
    }
    setTimeout(remind, rnd(REMIND_MIN, REMIND_MAX));
  }
  hint?.addEventListener("click", () => { hideHint(); toggle.click(); });

  // --- физика
  function step(dt, t) {
    const excite = 1 + hover * 1.2;
    for (const b of balls) {
      // плавное «течение» (псевдошум)
      b.vx += Math.sin(t * 0.7 + b.seed) * 0.35 * dt * excite;
      b.vy += Math.cos(t * 0.6 + b.seed * 1.3) * 0.35 * dt * excite;
      b.vz += Math.sin(t * 0.5 + b.seed * 0.7) * 0.25 * dt;
      // к центру; при открытом меню — сильнее
      const pull = 0.5 + open * 4;
      b.vx -= b.x * pull * dt;
      b.vy -= b.y * pull * dt;
      b.vz -= b.z * pull * dt;
      // к курсору
      b.vx += mouse.x * mouse.k * 1.1 * dt;
      b.vy += mouse.y * mouse.k * 1.1 * dt;
    }
    // отталкивание шариков
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 0.001;
        const min = (a.r + b.r) * (1 - open * 0.5);
        if (d < min) {
          const f = ((min - d) / d) * 6 * dt;
          a.vx -= dx * f; a.vy -= dy * f; a.vz -= dz * f;
          b.vx += dx * f; b.vy += dy * f; b.vz += dz * f;
        }
      }
    }
    // движение, затухание, стенки сферы
    const damp = Math.pow(0.35, dt);
    for (const b of balls) {
      b.vx *= damp; b.vy *= damp; b.vz *= damp;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const lim = 1 - b.r * 0.25; // шарики могут упираться в стекло и уходить за край
      const d = Math.hypot(b.x, b.y, b.z);
      if (d > lim) {
        const nx = b.x / d, ny = b.y / d, nz = b.z / d;
        b.x = nx * lim; b.y = ny * lim; b.z = nz * lim;
        const vn = b.vx * nx + b.vy * ny + b.vz * nz;
        if (vn > 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; b.vz -= 1.6 * vn * nz; }
      }
    }
  }

  // --- рисование
  function drawBall(x, y, r, col, blur, alpha) {
    // объёмный шарик: светлее сверху слева, темнее к краю; blur — мягкий край
    const [base, light, dark] = col;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * (1 + blur));
    const edge = 1 / (1 + blur);
    g.addColorStop(0, rgba(light, alpha));
    g.addColorStop(0.55 * edge, rgba(base, alpha));
    g.addColorStop(0.88 * edge, rgba(dark, alpha));
    g.addColorStop(edge, rgba(dark, alpha * (blur > 0.05 ? 0.75 : 1)));
    g.addColorStop(1, rgba(dark, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * (1 + blur), 0, Math.PI * 2);
    ctx.fill();
  }

  // ровная сетка белых точек, «натянутая» на шарик: к краю точки мельче и прозрачнее
  function drawGrid(x, y, r, blur, alpha) {
    const step = r * 0.17, base = r * 0.022;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.97, 0, Math.PI * 2);
    ctx.clip();
    for (let gy = -r; gy <= r; gy += step) {
      for (let gx = -r; gx <= r; gx += step) {
        const d = Math.hypot(gx, gy) / r;
        if (d > 0.95) continue;
        const k = Math.sqrt(1 - d * d);
        const size = base * (0.45 + 0.75 * k) * (1 + blur * 0.8);
        if (size < 0.25) continue;
        ctx.fillStyle = `rgba(255,255,255,${(0.85 - blur * 0.45) * alpha * (0.35 + 0.65 * k)})`;
        ctx.beginPath();
        ctx.arc(x + gx * (0.75 + 0.25 * k), y + gy * (0.75 + 0.25 * k), size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // размытая линия: несколько проходов с растущей толщиной и падающей прозрачностью
  function softStroke(path, style, width, alpha) {
    for (let i = 4; i >= 0; i--) {
      ctx.globalAlpha = alpha * (i === 0 ? 0.55 : 0.12);
      ctx.lineWidth = width * (1 + i * 1.6);
      ctx.strokeStyle = style;
      path();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(t) {
    const c = S / 2;
    const breath = 1 + Math.sin(t * 1.3) * 0.015 + pulse * 0.06;
    const R = S * 0.42 * breath;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);

    // свечение вокруг
    const glow = ctx.createRadialGradient(c, c, R * 0.85, c, c, R * 1.22);
    glow.addColorStop(0, rgba(PEACH[0], 0.26 + hover * 0.12 + pulse * 0.25));
    glow.addColorStop(0.5, rgba(TEAL[0], 0.14 + pulse * 0.12));
    glow.addColorStop(1, rgba(TEAL[0], 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    // тело стекла
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    const body = ctx.createRadialGradient(c - R * 0.3, c - R * 0.35, 0, c, c, R);
    body.addColorStop(0, "rgba(255,255,255,0.97)");
    body.addColorStop(0.75, "rgba(250,252,252,0.97)");
    body.addColorStop(1, "rgba(232,244,245,0.97)");
    ctx.fillStyle = body;
    ctx.fill();

    // шарики (дальние раньше)
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, R * 0.985, 0, Math.PI * 2);
    ctx.clip();
    const fade = 1 - open * 0.65;
    [...balls].sort((a, b) => a.z - b.z).forEach((b) => {
      const persp = 1 + b.z * 0.18;
      const x = c + b.x * R * persp, y = c + b.y * R * persp;
      const r = b.r * R * persp;
      const blur = Math.min(0.9, Math.abs(b.z - 0.05) * 0.9); // глубина резкости
      const alpha = (0.95 - Math.max(0, -b.z) * 0.25) * fade;
      drawBall(x, y, r, b.col, blur, alpha);
      if (b.digital) drawGrid(x, y, r, blur, alpha);
    });
    ctx.restore();

    // стекло поверх: дымка по краю, переливчатая кайма, блики
    const rim = ctx.createRadialGradient(c, c, R * 0.72, c, c, R);
    rim.addColorStop(0, "rgba(255,255,255,0)");
    rim.addColorStop(0.85, "rgba(255,255,255,0.35)");
    rim.addColorStop(1, "rgba(255,255,255,0.75)");
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.fill();

    const edge = ctx.createLinearGradient(c - R, c - R, c + R, c + R);
    edge.addColorStop(0, "rgba(150,226,232,1)");
    edge.addColorStop(0.5, "rgba(255,190,160,1)");
    edge.addColorStop(0.8, "rgba(252,210,140,1)");
    edge.addColorStop(1, "rgba(150,226,232,1)");
    softStroke(() => { ctx.beginPath(); ctx.arc(c, c, R - dpr, 0, Math.PI * 2); }, edge, dpr * 1, 0.85);

    ctx.save();
    ctx.translate(c - R * 0.38, c - R * 0.5);
    ctx.rotate(-0.6);
    const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.4);
    hl.addColorStop(0, "rgba(255,255,255,0.9)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.4, R * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // нижний отражённый блик — размытый
    ctx.lineCap = "round";
    softStroke(() => { ctx.beginPath(); ctx.arc(c, c, R * 0.86, Math.PI * 0.22, Math.PI * 0.72); }, "#fff", dpr * 1.3, 0.9);
  }

  if (reducedMotion.matches) {
    for (let i = 0; i < 120; i++) step(1 / 60, i / 60);
    draw(0);
    return;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      hover += (hoverT - hover) * 0.08;
      open += (openT - open) * 0.1;
      pulse *= Math.pow(0.15, dt);
      mouse.k *= Math.pow(0.6, dt); // курсор замер — интерес угасает
      step(dt, now / 1000);
      draw(now / 1000);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setTimeout(remind, FIRST_REMIND);
}
