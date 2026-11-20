/* Счётчики цифр: от 0 до значения data-count при появлении на экране */

import { $$ } from "../utils/dom.js";

const DURATION = 1600;

function animate(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.countSuffix || "";
  const start = performance.now();

  const step = (now) => {
    const k = Math.min(1, (now - start) / DURATION);
    const eased = 1 - (1 - k) ** 4;
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function initCounters() {
  const items = $$("[data-count]");
  if (!items.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        animate(target);
      });
    },
    { threshold: 0.6 },
  );

  items.forEach((el) => observer.observe(el));
}
