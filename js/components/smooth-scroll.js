/* Плавная прокрутка к якорям с учётом фиксированной шапки */

import { scrollToElement } from "../utils/scroll.js";

export function initSmoothScroll() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href^='#']");
    if (!link || link.hasAttribute("data-modal-open")) return;

    const id = link.getAttribute("href");
    if (id === "#" || id.length < 2) return;

    const target = document.querySelector(id);
    if (!target) return;

    e.preventDefault();
    scrollToElement(target);
    history.replaceState(null, "", id);
  });
}
