/*
  «Живой градиентный шар» помощника — кнопка в правом нижнем углу.
  Рисунок — картинка assets/images/common/ai-blob.webp (бирюзово-песочный объект
  с прозрачным фоном) внутри span[data-ai-orb]. Скрипт двигает её как упругое тело:
  — всё время «дышит» и медленно покачивается, завиток внутри будто вращается;
  — тянется и наклоняется к курсору, по нему бежит мягкий блик (.ai-orb__shine);
  — при наведении чуть увеличивается, при нажатии упруго сплющивается и отпружинивает;
  — раз в 2–3 минуты «напоминает о себе»: подпрыгивает, покачивается
    и показывает подсказку [data-ai-hint];
  — при открытом меню сжимается и бледнеет, в центре — крестик (svg-иконка поверх).
  Без анимации (prefers-reduced-motion) — статичная картинка без напоминаний.
  Анимируется только transform и opacity — это дёшево для браузера.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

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

  let hoverT = 0, openT = 0, shine = 0;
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
      rot.v += rnd(-140, 140);
      shine = 1;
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

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      const t = now / 1000;
      step(hover, hoverT, 40, 12, dt);
      mouse.k *= Math.pow(0.75, dt);
      shine *= Math.pow(0.25, dt);
      const h = hover.x, m = mouse.k, open = openT;

      // покой: дыхание и медленное покачивание
      const breath = Math.sin(t * 1.3) * 0.035;
      const sway = Math.sin(t * 0.45) * 9 + Math.sin(t * 0.83 + 1.3) * 4;

      // курсор: тянется к нему и наклоняется
      const tx = mouse.x * m * 7 * (1 - open);
      const ty = mouse.y * m * 7 * (1 - open) + Math.sin(t * 0.9) * 1.5;
      const tr = sway * (1 + h * 0.6) + mouse.x * m * 14;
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
      // блик смещается к курсору, ярче при наведении и при напоминании
      body.style.setProperty("--sx", `${(42 + mouse.x * m * 18).toFixed(1)}%`);
      body.style.setProperty("--sy", `${(38 + mouse.y * m * 18).toFixed(1)}%`);
      body.style.setProperty("--sh", Math.min(1, h * 0.55 + m * 0.25 + shine * 0.7).toFixed(3));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(remind, FIRST_REMIND);
}
