/* Шапка: прячется при прокрутке вниз, возвращается при прокрутке вверх; полоса прогресса */

import { $ } from "../utils/dom.js";
import { onFrame } from "../utils/frame.js";

export function initHeader() {
  const header = $("#header");
  if (!header) return;

  const progress = $("[data-scroll-progress]", header);
  let lastY = window.scrollY;

  onFrame(() => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    if (Math.abs(y - lastY) > 4) {
      const menuOpen = document.body.classList.contains("is-menu-open");
      header.classList.toggle("is-hidden", y > lastY && y > 400 && !menuOpen);
      lastY = y;
    }
  });
}
