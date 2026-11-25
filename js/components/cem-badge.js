/* Знак «Резидент ЦЭМ»: после прокрутки в правом верхнем углу появляется маленький квадрат */

import { $ } from "../utils/dom.js";
import { isDesktop } from "../utils/media.js";
import { onFrame } from "../utils/frame.js";

export function initCemBadge() {
  const badge = $("[data-cem-badge]");
  const mini = $("[data-cem-mini]");
  if (!badge || !mini) return;

  let shown = false;
  onFrame(() => {
    // большой знак ушёл под шапку
    const gone = isDesktop() && badge.getBoundingClientRect().bottom <= $("#header").offsetHeight;
    if (gone === shown) return;
    shown = gone;
    mini.classList.toggle("is-visible", gone);
    mini.tabIndex = gone ? 0 : -1;
  });
}
