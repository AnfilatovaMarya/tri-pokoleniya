/*
  Встраивает SVG-файл в страницу (карта), чтобы работали шрифт сайта и CSS-анимации.
  Если файл не загрузился — остаётся обычная картинка <img>.
*/

import { $$ } from "../utils/dom.js";

export function initInlineSvg() {
  $$("[data-inline-svg]").forEach(async (frame) => {
    try {
      const response = await fetch(frame.dataset.inlineSvg);
      if (!response.ok) return;
      const text = await response.text();
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const svg = doc.documentElement;
      if (svg.nodeName.toLowerCase() !== "svg") return;
      const alt = frame.querySelector("img")?.alt;
      svg.setAttribute("role", "img");
      if (alt) svg.setAttribute("aria-label", alt);
      frame.replaceChildren(document.importNode(svg, true));
    } catch {
      /* остаётся <img> */
    }
  });
}
