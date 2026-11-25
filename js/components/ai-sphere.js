/*
  «Стеклянная сфера» помощника — кнопка в правом нижнем углу.
  Прозрачный стеклянный шар, внутри — кольцо перламутровых «молекул»
  (белый → персиковый → коралловый → золотой).

  Два слоя-картинки из assets/images/common/ (вырезаны из утверждённого рендера):
  — ai-sphere-shell.webp — пустое стекло (неподвижно);
  — ai-sphere-core.webp  — молекулы с мягким краем (вращаются внутри шара).
  Canvas [data-ai-sphere] в кнопке [data-messenger-toggle] собирает их и добавляет
  стеклянный блик поверх содержимого.

  Поведение: молекулы медленно вращаются и «дышат», смещаются к курсору (параллакс за стеклом),
  при наведении вращение ускоряется; раз в несколько секунд — жест (быстрый поворот или «вдох»);
  при открытом меню содержимое бледнеет и уменьшается, в центре — крестик (svg-иконка поверх).
  prefers-reduced-motion — статичный кадр.
*/

import { $ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const SHELL = "assets/images/common/ai-sphere-shell.webp";
const CORE = "assets/images/common/ai-sphere-core.webp";

const load = (src) => new Promise((res, rej) => {
  const img = new Image();
  img.decoding = "async";
  img.onload = () => res(img);
  img.onerror = rej;
  img.src = src;
});

const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export function initAiSphere() {
  const toggle = $("[data-messenger-toggle]");
  const root = $("[data-messenger]");
  const canvas = $("[data-ai-sphere]", toggle || document);
  if (!toggle || !root || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let S = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    S = Math.round((canvas.clientWidth || 84) * dpr);
    canvas.width = canvas.height = S;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  let hover = 0, hoverT = 0, open = 0, openT = 0;
  const lean = { x: 0, y: 0 }, leanT = { x: 0, y: 0 };
  let angle = 0, last = performance.now();
  let gesture = null;
  let nextGesture = performance.now() + 4000;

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

  Promise.all([load(SHELL), load(CORE)]).then(([shell, core]) => {
    function draw(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      hover += (hoverT - hover) * 0.1;
      open += (openT - open) * 0.12;
      lean.x += (leanT.x - lean.x) * 0.06;
      lean.y += (leanT.y - lean.y) * 0.06;

      if (!gesture && !openT && now > nextGesture) {
        gesture = { kind: Math.random() < 0.6 ? "spin" : "breath", t0: now };
        nextGesture = now + 7000 + Math.random() * 5000;
      }
      let spin = 0, breath = 0;
      if (gesture) {
        const k = Math.min(1, (now - gesture.t0) / 1000 / (gesture.kind === "spin" ? 1.4 : 1.2));
        if (gesture.kind === "spin") spin = easeInOut(k) * (Math.PI / 3);
        else breath = Math.sin(k * Math.PI);
        if (k >= 1) {
          if (gesture.kind === "spin") angle += Math.PI / 3;
          gesture = null;
          spin = 0;
        }
      }
      angle += dt * (0.18 + hover * 0.55);

      const c = S / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, S, S);

      // стекло
      ctx.drawImage(shell, 0, 0, S, S);

      // молекулы: вращение, «дыхание», параллакс к курсору
      const scale = (1 + 0.025 * Math.sin(t * 1.2) + breath * 0.06 + hover * 0.03) * (1 - open * 0.25);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, S * 0.47, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = 1 - open * 0.75;
      ctx.translate(c + lean.x * S * 0.03, c + lean.y * S * 0.03);
      ctx.rotate(angle + spin);
      ctx.scale(scale, scale);
      ctx.drawImage(core, -S / 2, -S / 2, S, S);
      ctx.restore();

      // блик стекла поверх содержимого
      ctx.save();
      ctx.translate(c - S * 0.17, c - S * 0.22);
      ctx.rotate(-0.6);
      const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.22);
      hl.addColorStop(0, `rgba(255,255,255,${0.55 + hover * 0.2})`);
      hl.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = hl;
      ctx.beginPath();
      ctx.ellipse(0, 0, S * 0.22, S * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // тонкая светлая кайма
      ctx.beginPath();
      ctx.arc(c, c, S * 0.485, Math.PI * 0.95, Math.PI * 1.55);
      ctx.lineWidth = S * 0.008;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.stroke();
    }

    if (reducedMotion.matches) {
      draw(performance.now());
      return;
    }
    const loop = (now) => {
      if (!document.hidden) draw(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }).catch(() => {});
}
