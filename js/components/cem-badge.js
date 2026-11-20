/* Знак «Резидент ЦЭМ»: после прокрутки закрепляется под шапкой (только синий квадрат) */

import { $, isDesktop, onFrame, remToPx } from "../utils/dom.js";

export function initCemBadge() {
  const badge = $("[data-cem-badge]");
  if (!badge) return;

  onFrame(() => {
    badge.classList.toggle("is-stuck", isDesktop() && window.scrollY >= remToPx(8.3));
  });
}
