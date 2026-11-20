/* Знак «Резидент ЦЭМ»: после прокрутки закрепляется под шапкой (только синий квадрат) */

import { $ } from "../utils/dom.js";
import { isDesktop, remToPx } from "../utils/media.js";
import { onFrame } from "../utils/frame.js";

export function initCemBadge() {
  const badge = $("[data-cem-badge]");
  if (!badge) return;

  onFrame(() => {
    badge.classList.toggle("is-stuck", isDesktop() && window.scrollY >= remToPx(8.3));
  });
}
