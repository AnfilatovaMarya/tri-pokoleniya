/*
  «Живой градиентный шар» помощника — кнопка в правом нижнем углу.
  Рисунок — SVG из Figma (5 размытых кругов: бирюзовое сияние, коралловый, два бирюзовых,
  светлое ядро) прямо в разметке: svg[data-ai-orb] > g[data-orb-layer].
  Каждый слой — отдельное тело на пружине:
  — постоянно плавает по своей орбите, весь шар «дышит»;
  — тянется к курсору (слои на разной «глубине» — получается объём и параллакс);
  — при наведении слои раскрываются и движутся живее, при нажатии — упругий толчок;
  — раз в 2–3 минуты «напоминает о себе»: толчок, вспышка сияния и подсказка [data-ai-hint];
  — при открытом меню слои собираются к центру и бледнеют, в центре — крестик (svg-иконка поверх).
  Без анимации (prefers-reduced-motion) — статичный рисунок без напоминаний.
*/

import { $, $$ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const REMIND_MIN = 120000; // 2 мин
const REMIND_MAX = 180000; // 3 мин
const FIRST_REMIND = 45000; // первое напоминание — через 45 с

const rnd = (a, b) => a + Math.random() * (b - a);

export function initAiOrb() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const svg = $("[data-ai-orb]", toggle || document);
  const hint = $("[data-ai-hint]", root || document);
  if (!toggle || !root || !svg) return;

  const CX = 59, CY = 63; // центр рисунка в координатах viewBox

  // параметры слоёв: depth — сила параллакса, orbit — радиус плавания, f — скорость
  const layers = $$("[data-orb-layer]", svg).map((el, i) => {
    const [x, y] = (el.dataset.orbCenter || `${CX} ${CY}`).split(" ").map(Number);
    return {
      el, x, y, i,
      depth: parseFloat(el.dataset.orbDepth || "1"),
      orbit: parseFloat(el.dataset.orbOrbit || "3"),
      f: rnd(0.35, 0.6) * (i % 2 ? -1 : 1),
      ph: rnd(0, Math.PI * 2),
      // пружина: смещение и скорость
      dx: 0, dy: 0, vx: 0, vy: 0, s: 1, vs: 0,
    };
  });

  let hover = 0, hoverT = 0, open = 0, openT = 0, glow = 0;
  const mouse = { x: 0, y: 0, k: 0 };

  toggle.addEventListener("pointerenter", () => { hoverT = 1; kick(4); });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });
  toggle.addEventListener("pointerdown", () => { kick(9, 0.18); glow = 1; });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    mouse.k = d < 420 ? 1 - d / 420 : 0;
    mouse.x = d ? dx / d : 0;
    mouse.y = d ? dy / d : 0;
  }, { passive: true });
  new MutationObserver(() => {
    openT = root.classList.contains("is-open") ? 1 : 0;
    if (openT) hideHint();
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  // толчок: случайная скорость каждому слою и «вздох» масштаба
  function kick(power, scale = 0.08) {
    layers.forEach((l) => {
      l.vx += rnd(-1, 1) * power * l.depth;
      l.vy += rnd(-1, 1) * power * l.depth;
      l.vs += scale * rnd(0.6, 1.2);
    });
  }

  // напоминание
  let hintTimer = 0;
  function hideHint() {
    hint?.classList.remove("is-visible");
    clearTimeout(hintTimer);
  }
  function remind() {
    if (!openT && !document.hidden && !reducedMotion.matches) {
      kick(12, 0.22);
      glow = 1;
      if (hint) {
        hint.classList.add("is-visible");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(hideHint, 5000);
      }
    }
    setTimeout(remind, rnd(REMIND_MIN, REMIND_MAX));
  }
  hint?.addEventListener("click", () => { hideHint(); toggle.click(); });

  function apply(l, ox, oy, sc, alpha) {
    l.el.setAttribute("transform",
      `translate(${(l.x + ox).toFixed(2)} ${(l.y + oy).toFixed(2)}) scale(${sc.toFixed(3)}) translate(${-l.x} ${-l.y})`);
    l.el.style.opacity = alpha.toFixed(3);
  }

  if (reducedMotion.matches) return;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      const t = now / 1000;
      hover += (hoverT - hover) * 0.08;
      open += (openT - open) * 0.1;
      glow *= Math.pow(0.2, dt);
      mouse.k *= Math.pow(0.7, dt);
      const breath = 1 + Math.sin(t * 1.25) * 0.03;

      layers.forEach((l) => {
        // цель: орбита + курсор (+ раскрытие при наведении), при открытом меню — центр
        const amp = l.orbit * (1 + hover * 0.8);
        let tx = Math.cos(t * l.f + l.ph) * amp + mouse.x * mouse.k * 7 * l.depth;
        let ty = Math.sin(t * l.f * 0.9 + l.ph) * amp + mouse.y * mouse.k * 7 * l.depth;
        tx += (l.x - CX) * hover * 0.18;
        ty += (l.y - CY) * hover * 0.18;
        tx *= 1 - open;
        ty *= 1 - open;
        tx += (CX - l.x) * open * 0.6;
        ty += (CY - l.y) * open * 0.6;
        // пружина с затуханием
        const k = 22, c = 7;
        l.vx += ((tx - l.dx) * k - l.vx * c) * dt;
        l.vy += ((ty - l.dy) * k - l.vy * c) * dt;
        l.dx += l.vx * dt;
        l.dy += l.vy * dt;
        const ts = breath * (1 + hover * 0.06) * (1 - open * 0.15) + (l.i === 0 ? glow * 0.35 : 0);
        l.vs += ((ts - l.s) * 30 - l.vs * 6) * dt;
        l.s += l.vs * dt;
        const alpha = (1 - open * 0.55) * (l.i === 0 ? Math.min(1, 1 + glow * 0.6) : 1);
        apply(l, l.dx, l.dy, l.s, alpha);
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(remind, FIRST_REMIND);
}
