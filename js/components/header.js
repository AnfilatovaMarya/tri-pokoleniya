/* Шапка: закреплена сверху всегда; полоса прогресса прокрутки */

import { $ } from "../utils/dom.js";
import { onFrame } from "../utils/frame.js";

export function initHeader() {
  const header = $("#header");
  if (!header) return;

  const progress = $("[data-scroll-progress]", header);

  onFrame(() => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  });
}
