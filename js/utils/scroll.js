/* Прокрутка к элементу с учётом фиксированной шапки */

import { isDesktop, reducedMotion, remToPx } from "./media.js";

/* Высота шапки + небольшой зазор: 11rem на десктопе, 70px на телефоне */
export function headerOffset() {
  return isDesktop() ? remToPx(11) : 70;
}

export function scrollToElement(target) {
  const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
  window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
}
