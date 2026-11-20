/*
  3D-тур по этажу: связь легенды и схемы.
  — наведение / фокус / клик по кнопке легенды [data-floor-target] или по зоне схемы [data-floor-zone]
    подсвечивает зону, её метку и строку легенды;
  — на десктопе схема слегка наклоняется вслед за мышью (объём, «3D»).
*/

import { $, $$ } from "../utils/dom.js";
import { isDesktop, reducedMotion } from "../utils/media.js";

export function initFloorPlan() {
  const root = $("[data-floor-plan]");
  if (!root) return;

  const buttons = $$("[data-floor-target]", root);
  const zones = $$("[data-floor-zone]", root);
  const initial = buttons.find((b) => b.classList.contains("is-active"))?.dataset.floorTarget;

  const activate = (name) => {
    buttons.forEach((b) => {
      const on = b.dataset.floorTarget === name;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    zones.forEach((z) => z.classList.toggle("is-active", z.dataset.floorZone === name));
  };

  buttons.forEach((b) => {
    const name = b.dataset.floorTarget;
    b.addEventListener("mouseenter", () => activate(name));
    b.addEventListener("focus", () => activate(name));
    b.addEventListener("click", () => activate(name));
  });

  zones.forEach((z) => {
    z.addEventListener("mouseenter", () => activate(z.dataset.floorZone));
    z.addEventListener("click", () => activate(z.dataset.floorZone));
  });

  if (initial) activate(initial);
  centerOnClinic(root);

  initTilt($("[data-floor-tilt]", root));
}

// телефон: схема шире экрана и листается — показываем сразу клинику
function centerOnClinic(root) {
  const scroller = $(".tour__map", root);
  const pin = $(".fp-pin--clinic", root);
  if (!scroller || !pin || isDesktop()) return;
  requestAnimationFrame(() => {
    const s = scroller.getBoundingClientRect();
    const p = pin.getBoundingClientRect();
    scroller.scrollLeft += p.left + p.width / 2 - (s.left + s.width / 2);
  });
}

function initTilt(plan) {
  if (!plan || reducedMotion.matches || !window.matchMedia("(pointer: fine)").matches) return;

  const MAX = 5; // градусов
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let raf = 0;

  const tick = () => {
    x += (targetX - x) * 0.08;
    y += (targetY - y) * 0.08;
    plan.style.setProperty("--tilt-x", `${x.toFixed(2)}deg`);
    plan.style.setProperty("--tilt-y", `${y.toFixed(2)}deg`);
    raf = Math.abs(targetX - x) > 0.01 || Math.abs(targetY - y) > 0.01 ? requestAnimationFrame(tick) : 0;
  };
  const start = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  plan.addEventListener("mousemove", (e) => {
    if (!isDesktop()) return;
    const r = plan.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    targetY = px * MAX * 2;
    targetX = -py * MAX * 2;
    start();
  });
  plan.addEventListener("mouseleave", () => {
    targetX = 0;
    targetY = 0;
    start();
  });
}
