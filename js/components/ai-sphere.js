/*
  «Стеклянная сфера» помощника — кнопка в правом нижнем углу.
  Строгий круглый стеклянный шар; внутри — «ДНК-связи»: кружки, которые сливаются
  мягкими перемычками (метаболы), расходятся и снова соединяются.
  Цвета — градиент фирменных бирюзового, кораллового и песочного, объём — светлыми бликами.

  Как рисуется (canvas [data-ai-sphere] в кнопке [data-messenger-toggle]):
  — кружки и тонкие «шейки» между ними (классическая кривая метабола: перемычка
    из двух кривых Безье, касательных к обоим кругам); шейка появляется, когда кружки сближаются;
  — всё заливается одним градиентом: бирюзовый → светлый → коралловый/песочный
    (без грязного смешения цветов), на каждом кружке — объёмный блик;
  — поверх — стекло: светлая заливка, кайма с градиентом, белое внутреннее кольцо, блики.
  Поведение: связи «дышат» и вращаются, при наведении стягиваются плотнее и крутятся быстрее,
  раз в несколько секунд — жест (все связи замыкаются / поворот); при открытом меню
  содержимое бледнеет, в центре — крестик. prefers-reduced-motion — статичный кадр.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

// перемычка-метабол между двумя кругами (по алгоритму H. Sato); null — если слишком далеко
function neck(x1, y1, r1, x2, y2, r2, v = 0.5, handle = 2.4) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d > (r1 + r2) * 1.9 || d <= Math.abs(r1 - r2)) return null;
  let u1 = 0, u2 = 0;
  if (d < r1 + r2) {
    u1 = Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d));
    u2 = Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d));
  }
  const ab = Math.atan2(y2 - y1, x2 - x1);
  const spread = Math.acos((r1 - r2) / d);
  const a1 = ab + u1 + (spread - u1) * v, a2 = ab - u1 - (spread - u1) * v;
  const a3 = ab + Math.PI - u2 - (Math.PI - u2 - spread) * v, a4 = ab - Math.PI + u2 + (Math.PI - u2 - spread) * v;
  const pt = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const p1 = pt(x1, y1, a1, r1), p2 = pt(x1, y1, a2, r1), p3 = pt(x2, y2, a3, r2), p4 = pt(x2, y2, a4, r2);
  const tot = r1 + r2;
  const d2 = Math.min(v * handle, Math.hypot(p3[0] - p1[0], p3[1] - p1[1]) / tot) * Math.min(1, (d * 2) / tot);
  const h1 = pt(p1[0], p1[1], a1 - Math.PI / 2, r1 * d2), h2 = pt(p2[0], p2[1], a2 + Math.PI / 2, r1 * d2);
  const h3 = pt(p3[0], p3[1], a3 + Math.PI / 2, r2 * d2), h4 = pt(p4[0], p4[1], a4 - Math.PI / 2, r2 * d2);
  return [p1, h1, h3, p3, p4, h4, h2, p2];
}

// узлы: d — расстояние от центра (доля радиуса), a — угол, r — радиус кружка, k — «дыхание»
function buildNodes() {
  const nodes = [{ d: 0, a: 0, r: 0.17, k: 0 }];
  for (let i = 0; i < 4; i++) nodes.push({ d: 0.44, a: (i / 4) * Math.PI * 2, r: 0.1, k: 0.06, ph: i * 1.3 });
  for (let i = 0; i < 8; i++) {
    // пары «гантелек» на среднем кольце: соседние кружки то сливаются, то расходятся
    const pair = Math.floor(i / 2);
    const side = i % 2 ? 1 : -1;
    nodes.push({ d: 0.62, a: (pair / 4) * Math.PI * 2 + Math.PI / 4, side, r: 0.08, k: 0, pair, ring: true, ph: pair * 1.7 });
  }
  for (let i = 0; i < 8; i++) nodes.push({ d: 0.86, a: (i / 8) * Math.PI * 2 + Math.PI / 8, r: 0.045, k: 0.025, ph: i * 0.9 });
  return nodes;
}

export function initAiSphere() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const canvas = $("[data-ai-sphere]", toggle || document);
  if (!toggle || !root || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let S = 0, dpr = 1;
  // связи рисуются в отдельный слой целиком непрозрачными, затем слой кладётся с нужной прозрачностью
  const layer = document.createElement("canvas");
  const lctx = layer.getContext("2d");

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = canvas.clientWidth || 84;
    S = Math.round(css * dpr);
    canvas.width = canvas.height = S;
    layer.width = layer.height = S;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  const nodes = buildNodes();

  let hover = 0, hoverT = 0, open = 0, openT = 0;
  const lean = { x: 0, y: 0 }, leanT = { x: 0, y: 0 };
  let gesture = null;
  let nextGesture = performance.now() + 3500;

  toggle.addEventListener("pointerenter", () => { hoverT = 1; });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy), k = d < 360 ? 1 - d / 360 : 0;
    leanT.x = d ? (dx / d) * k : 0;
    leanT.y = d ? (dy / d) * k : 0;
  }, { passive: true });
  new MutationObserver(() => { openT = root.classList.contains("is-open") ? 1 : 0; })
    .observe(root, { attributes: true, attributeFilter: ["class"] });

  let spin = 0, last = performance.now();

  // связи: какие кружки соединяются шейками
  const links = [];
  for (let i = 1; i <= 4; i++) links.push([0, i]); // центр — 4 «руки»
  for (let p = 0; p < 4; p++) links.push([5 + p * 2, 6 + p * 2]); // гантельки на кольце

  function drawBonds(P, c, R) {
    const g = lctx;
    g.clearRect(0, 0, S, S);
    // общий градиент: бирюзовый → светлый → коралловый → песочный
    const ang = performance.now() / 4000;
    const gx = Math.cos(ang) * R * 0.75, gy = Math.sin(ang) * R * 0.75;
    const grad = g.createLinearGradient(c - gx, c - gy, c + gx, c + gy);
    grad.addColorStop(0, "rgb(42,170,184)");
    grad.addColorStop(0.45, "rgb(140,214,222)");
    grad.addColorStop(0.62, "rgb(255,190,170)");
    grad.addColorStop(0.82, "rgb(252,124,98)");
    grad.addColorStop(1, "rgb(252,196,124)");
    g.fillStyle = grad;

    // каждая фигура — отдельной заливкой, чтобы стыки не давали «дыр»
    P.forEach((p) => {
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
    });
    links.forEach(([i, j]) => {
      const a = P[i], b = P[j];
      const k = neck(a.x, a.y, a.r, b.x, b.y, b.r);
      if (!k) return;
      const [p1, h1, h3, p3, p4, h4, h2, p2] = k;
      g.beginPath();
      g.moveTo(p1[0], p1[1]);
      g.bezierCurveTo(h1[0], h1[1], h3[0], h3[1], p3[0], p3[1]);
      g.lineTo(p4[0], p4[1]);
      g.bezierCurveTo(h4[0], h4[1], h2[0], h2[1], p2[0], p2[1]);
      g.closePath();
      g.fill();
      // перекрыть возможный шов по линии центров
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.lineWidth = Math.min(a.r, b.r) * 0.6;
      g.strokeStyle = grad;
      g.stroke();
    });

    // объём: блик на каждом кружке
    P.forEach((p) => {
      const hx = p.x - p.r * 0.35, hy = p.y - p.r * 0.38;
      const hg = g.createRadialGradient(hx, hy, 0, hx, hy, p.r * 0.95);
      hg.addColorStop(0, "rgba(255,255,255,0.6)");
      hg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = hg;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
    });

    ctx.globalAlpha = 1 - open * 0.7;
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    hover += (hoverT - hover) * 0.1;
    open += (openT - open) * 0.12;
    lean.x += (leanT.x - lean.x) * 0.06;
    lean.y += (leanT.y - lean.y) * 0.06;

    if (!gesture && !openT && now > nextGesture) {
      gesture = { kind: Math.random() < 0.55 ? "bond" : "turn", t0: now };
      nextGesture = now + 6500 + Math.random() * 5000;
    }
    let bond = 0, turn = 0;
    if (gesture) {
      const g = (now - gesture.t0) / 1000;
      const dur = gesture.kind === "bond" ? 1.6 : 1.4;
      const k = Math.min(1, g / dur);
      if (gesture.kind === "bond") bond = Math.sin(k * Math.PI);
      else turn = (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2) * (Math.PI / 2);
      if (k >= 1) { gesture = null; if (turn) spin += Math.PI / 2; turn = 0; }
    }
    spin += dt * (0.12 + hover * 0.35);

    const c = S / 2;
    const R = S * 0.42; // радиус сферы
    const Ri = R * 0.9; // область содержимого
    const ox = lean.x * R * 0.05, oy = lean.y * R * 0.05;
    const tight = hover * 0.5 + bond; // стягивание связей

    // положения кружков в пикселях
    const P = nodes.map((n) => {
      let d = n.d;
      let a = n.a + spin + turn;
      if (n.ring) {
        // гантелька: две половинки вокруг своей точки, расстояние «дышит»
        const gap = 0.16 + 0.06 * Math.sin(t * 0.9 + n.ph) - tight * 0.06;
        a += n.side * gap;
      } else if (n.k) {
        d += n.k * Math.sin(t * 0.8 + n.ph) - tight * n.k * 1.2;
      }
      const shrink = 1 - open * 0.35;
      return {
        x: c + ox + Math.cos(a) * d * Ri * shrink,
        y: c + oy + Math.sin(a) * d * Ri * shrink,
        r: n.r * Ri * (1 + (n.d === 0 ? 0.05 * Math.sin(t * 1.3) : 0)),
        n,
      };
    });

    // --- сцена
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);

    // мягкая тень и свечение
    const glow = ctx.createRadialGradient(c, c + R * 0.1, R * 0.7, c, c + R * 0.1, R * 1.2);
    glow.addColorStop(0, `rgba(42,170,184,${0.18 + hover * 0.1})`);
    glow.addColorStop(1, "rgba(42,170,184,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    // тело шара — светлое стекло
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    const glass = ctx.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.05, c, c, R);
    glass.addColorStop(0, "rgba(255,255,255,0.98)");
    glass.addColorStop(0.65, "rgba(240,250,251,0.92)");
    glass.addColorStop(1, "rgba(206,236,240,0.9)");
    ctx.fillStyle = glass;
    ctx.fill();

    // содержимое
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, R * 0.97, 0, Math.PI * 2);
    ctx.clip();
    drawBonds(P, c, R);
    // стекло поверх содержимого: лёгкая дымка снизу-справа
    const haze = ctx.createRadialGradient(c + R * 0.45, c + R * 0.5, 0, c + R * 0.45, c + R * 0.5, R * 0.9);
    haze.addColorStop(0, "rgba(255,255,255,0.35)");
    haze.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();

    // кайма: градиент брендовых цветов
    ctx.beginPath();
    ctx.arc(c, c, R - dpr * 0.6, 0, Math.PI * 2);
    const rim = ctx.createLinearGradient(c - R, c - R, c + R, c + R);
    rim.addColorStop(0, "rgba(42,170,184,0.85)");
    rim.addColorStop(0.55, "rgba(252,124,98,0.55)");
    rim.addColorStop(1, "rgba(252,196,124,0.75)");
    ctx.lineWidth = dpr * 1.3;
    ctx.strokeStyle = rim;
    ctx.stroke();
    // внутреннее белое кольцо
    ctx.beginPath();
    ctx.arc(c, c, R * 0.93, 0, Math.PI * 2);
    ctx.lineWidth = dpr * 0.9;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.stroke();

    // блик сверху слева
    ctx.save();
    ctx.translate(c - R * 0.38, c - R * 0.5);
    ctx.rotate(-0.55);
    const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.42);
    hl.addColorStop(0, "rgba(255,255,255,0.95)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.42, R * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // отражение снизу
    ctx.beginPath();
    ctx.arc(c, c, R * 0.86, Math.PI * 0.2, Math.PI * 0.8);
    ctx.lineWidth = dpr * 1.6;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.stroke();
  }

  if (reducedMotion.matches) {
    draw(performance.now());
    return;
  }
  let visible = true;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
  const loop = (now) => {
    if (visible) draw(now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
