/*
  «Живое облако» помощника клиники — кнопка в правом нижнем углу (вместо иконки сообщения).
  Облако из четырёхконечных звёздочек с закруглёнными концами в цветах логотипа:
  — постоянно «дышит»: звёзды плавают, мерцают и чуть поворачиваются;
  — тянется к курсору, когда он рядом;
  — раз в несколько секунд делает «жест»: мерцание волной, вихрь или подпрыгивание;
  — при наведении раскрывается шире, при открытии меню собирается в кольцо, в центре — крестик.
  Звёзды рисуются в <svg data-ai-cloud> внутри кнопки [data-messenger-toggle].
  Отключение анимации: prefers-reduced-motion.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const NS = "http://www.w3.org/2000/svg";
// четырёхконечная звезда, концы скругляются обводкой того же цвета (stroke-linejoin: round)
const STAR = "M0,-1 C0.14,-0.14 0.14,-0.14 1,0 C0.14,0.14 0.14,0.14 0,1 C-0.14,0.14 -0.14,0.14 -1,0 C-0.14,-0.14 -0.14,-0.14 0,-1Z";

const TEAL = "#2aaab8";
const CORAL = "#fc7c62";
const AMBER = "#fcc47c";

// x, y — место в облаке (единицы viewBox −40…40), r — размер, c — цвет
const STARS = [
  { x: 0, y: -2, r: 15, c: TEAL },
  { x: -16, y: 9, r: 10, c: CORAL },
  { x: 15, y: 11, r: 9, c: AMBER },
  { x: -5, y: 20, r: 6, c: TEAL },
  { x: 19, y: -12, r: 7, c: CORAL },
  { x: -18, y: -12, r: 6.5, c: AMBER },
  { x: 5, y: -22, r: 4.5, c: TEAL },
  { x: -27, y: 1, r: 4, c: TEAL },
  { x: 27, y: 1, r: 4, c: CORAL },
  { x: 9, y: 24, r: 3.5, c: AMBER },
];

export function initAiCloud() {
  const toggle = $("[data-messenger-toggle]");
  const svg = $("[data-ai-cloud]", toggle || document);
  const root = $("[data-messenger]");
  if (!toggle || !svg || !root) return;

  const stars = STARS.map((s, i) => {
    const el = document.createElementNS(NS, "path");
    el.setAttribute("d", STAR);
    el.setAttribute("fill", s.c);
    el.setAttribute("stroke", s.c);
    el.setAttribute("class", "ai-cloud__star");
    svg.appendChild(el);
    return {
      ...s, el, i,
      p: Math.random() * Math.PI * 2, // фаза
      f: 0.6 + Math.random() * 0.6, // частота «плавания»
      ring: (i / STARS.length) * Math.PI * 2, // место в кольце (открытое меню)
      pulse: 0,
    };
  });

  let hover = 0, hoverT = 0;
  let open = 0, openT = 0;
  let lean = { x: 0, y: 0 }, leanT = { x: 0, y: 0 };
  let gesture = null;
  let nextGesture = performance.now() + 4000;

  toggle.addEventListener("pointerenter", () => { hoverT = 1; });
  toggle.addEventListener("pointerleave", () => { hoverT = 0; });

  // тянется к курсору (только мышь, в радиусе 320px)
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = toggle.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    const k = d < 320 ? (1 - d / 320) * 5 : 0;
    leanT = d ? { x: (dx / d) * k, y: (dy / d) * k } : { x: 0, y: 0 };
  }, { passive: true });

  new MutationObserver(() => { openT = root.classList.contains("is-open") ? 1 : 0; })
    .observe(root, { attributes: true, attributeFilter: ["class"] });

  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

  function startGesture(now) {
    const kinds = ["twinkle", "swirl", "hop"];
    gesture = { kind: kinds[Math.floor(Math.random() * kinds.length)], t0: now };
    nextGesture = now + 7000 + Math.random() * 5000;
  }

  function frame(now) {
    const t = now / 1000;
    hover += (hoverT - hover) * 0.12;
    open += (openT - open) * 0.12;
    lean.x += (leanT.x - lean.x) * 0.08;
    lean.y += (leanT.y - lean.y) * 0.08;

    if (!gesture && !openT && now > nextGesture) startGesture(now);

    let swirl = 0, hop = 0;
    if (gesture) {
      const g = (now - gesture.t0) / 1000;
      if (gesture.kind === "swirl") {
        const k = Math.min(1, g / 1.6);
        swirl = ease(k) * Math.PI * 2;
        if (k >= 1) gesture = null;
      } else if (gesture.kind === "hop") {
        const k = Math.min(1, g / 0.9);
        hop = Math.sin(k * Math.PI) * -6;
        if (k >= 1) gesture = null;
      } else {
        stars.forEach((s) => {
          const local = g - s.i * 0.07;
          s.pulse = local > 0 && local < 0.5 ? Math.sin((local / 0.5) * Math.PI) : 0;
        });
        if (g > 0.5 + stars.length * 0.07) gesture = null;
      }
    }

    const spread = 1 + hover * 0.14;
    stars.forEach((s) => {
      // облако
      const fx = Math.sin(t * s.f + s.p) * 1.8;
      const fy = Math.cos(t * s.f * 0.8 + s.p) * 1.8;
      let x = s.x * spread + fx + lean.x * (0.6 + s.r / 20);
      let y = s.y * spread + fy + lean.y * (0.6 + s.r / 20) + hop * (1 - s.r / 30);
      if (swirl && s.i) {
        const c = Math.cos(swirl), sn = Math.sin(swirl);
        [x, y] = [x * c - y * sn, x * sn + y * c];
      }
      // кольцо при открытом меню
      const a = s.ring + t * 0.6;
      const rx = Math.cos(a) * 26, ry = Math.sin(a) * 26;
      x = x + (rx - x) * open;
      y = y + (ry - y) * open;

      const twinkle = 1 + Math.sin(t * 1.7 + s.p * 2) * 0.08 + s.pulse * 0.4;
      const size = s.r * twinkle * (1 - open * 0.45) * (1 + hover * 0.06);
      const rot = Math.sin(t * 0.7 + s.p) * 14 + s.pulse * 45 + open * 45;
      s.el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${size.toFixed(2)})`);
    });

    requestAnimationFrame(frame);
  }

  if (reducedMotion.matches) {
    // статичное облако
    stars.forEach((s) => s.el.setAttribute("transform", `translate(${s.x} ${s.y}) scale(${s.r})`));
    return;
  }
  requestAnimationFrame(frame);
}
