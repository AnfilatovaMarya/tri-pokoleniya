/*
  Стеклянная сфера помощника — кнопка в правом нижнем углу.
  Саму сферу рисует WebGL (ai-sphere.js) на canvas[data-ai-sphere]: внутри вращается
  голубой объём и «моргает» матовая пластина. Этот модуль двигает сферу как упругое тело:
  — всё время «дышит» и чуть покачивается;
  — тянется к курсору, а внутренность сферы поворачивается вслед за ним;
  — при наведении чуть увеличивается, при нажатии упруго сплющивается и отпружинивает;
  — раз в 2–3 минуты «напоминает о себе»: подпрыгивает, быстро «моргает»
    и показывает подсказку [data-ai-hint];
  — при открытом меню сжимается и бледнеет, в центре — крестик (svg-иконка поверх).
  Без анимации (prefers-reduced-motion) или без WebGL — статичная картинка ai-sphere.webp.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";
import { createSphere } from "./ai-sphere.js";

const REMIND_MIN = 120000; // 2 мин
const REMIND_MAX = 180000; // 3 мин
const FIRST_REMIND = 45000; // первое напоминание — через 45 с

const rnd = (a, b) => a + Math.random() * (b - a);

// пружина: x — значение, v — скорость; k — жёсткость, c — затухание
const spring = (x = 0) => ({ x, v: 0 });
function step(s, target, k, c, dt) {
  s.v += ((target - s.x) * k - s.v * c) * dt;
  s.x += s.v * dt;
}

export function initAiOrb() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const body = $("[data-ai-orb]", toggle || document);
  const hint = $("[data-ai-hint]", root || document);
  if (!toggle || !root || !body) return;

  let hoverT = 0, openT = 0, boost = 0, clock = 0;
  const mouse = { x: 0, y: 0, k: 0 };

  // упругие величины: смещение, наклон, масштаб, сплющивание, поворот
  const px = spring(), py = spring(), rot = spring(), sc = spring(1), sq = spring(), op = spring(1);
  const hover = spring();

  toggle.addEventListener("pointerenter", () => { hoverT = 1; sc.v += 0.8; });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });
  toggle.addEventListener("pointerdown", () => { sq.v -= 2.2; sc.v -= 1; });
  toggle.addEventListener("pointerup", () => { sq.v += 2.4; rot.v += rnd(-60, 60); });

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    mouse.k = d < 460 ? 1 - d / 460 : 0;
    mouse.x = d ? dx / d : 0;
    mouse.y = d ? dy / d : 0;
  }, { passive: true });

  new MutationObserver(() => {
    openT = root.classList.contains("is-open") ? 1 : 0;
    if (openT) { hideHint(); sq.v += 2; }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  // напоминание
  let hintTimer = 0;
  function hideHint() {
    hint?.classList.remove("is-visible");
    clearTimeout(hintTimer);
  }
  function remind() {
    if (!openT && !document.hidden && !reducedMotion.matches) {
      py.v -= 140;          // подпрыгнуть
      sq.v += 3.5;          // вытянуться в прыжке
      rot.v += rnd(-60, 60);
      boost = 1;           // быстро «моргнуть»
      if (hint) {
        hint.classList.add("is-visible");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(hideHint, 5000);
      }
    }
    setTimeout(remind, rnd(REMIND_MIN, REMIND_MAX));
  }
  hint?.addEventListener("click", () => { hideHint(); toggle.click(); });

  if (reducedMotion.matches) return;

  const canvas = $("[data-ai-sphere]", body);
  const sphere = canvas ? createSphere(canvas) : null;
  let live = false;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      const t = now / 1000;
      step(hover, hoverT, 40, 12, dt);
      mouse.k *= Math.pow(0.75, dt);
      boost *= Math.pow(0.3, dt);
      clock += dt * (1 + boost * 3 + hover.x * 0.6);
      const h = hover.x, m = mouse.k, open = openT;

      // покой: дыхание и медленное покачивание
      const breath = Math.sin(t * 1.3) * 0.035;
      const sway = Math.sin(t * 0.45) * 3 + Math.sin(t * 0.83 + 1.3) * 1.5;

      // курсор: тянется к нему и наклоняется
      const tx = mouse.x * m * 7 * (1 - open);
      const ty = mouse.y * m * 7 * (1 - open) + Math.sin(t * 0.9) * 1.5;
      const tr = sway * (1 + h * 0.6) + mouse.x * m * 4;
      const ts = (1 + breath + h * 0.07) * (1 - open * 0.3);

      step(px, tx, 60, 9, dt);
      step(py, ty, 60, 7, dt);
      step(rot, tr, 30, 6, dt);
      step(sc, ts, 160, 11, dt);
      step(sq, Math.sin(t * 1.3 + 1.2) * 0.02, 140, 6, dt);
      step(op, 1 - open * 0.55, 40, 12, dt);

      const sx = sc.x * (1 + sq.x), sy = sc.x * (1 - sq.x);
      body.style.transform =
        `translate(${px.x.toFixed(2)}px, ${py.x.toFixed(2)}px) rotate(${rot.x.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      body.style.opacity = op.x.toFixed(3);
      if (sphere) {
        sphere.draw(clock, mouse.x * m * 0.6, -mouse.y * m * 0.6);
        if (!live) { live = true; body.classList.add("is-live"); }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(remind, FIRST_REMIND);
}
