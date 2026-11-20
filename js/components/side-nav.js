/*
  Боковая навигация: подсвечивает текущий раздел и прячется,
  когда проходит над широкими фото (элементы с data-hide-side-nav).
*/

import { $, $$ } from "../utils/dom.js";
import { onFrame } from "../utils/frame.js";

export function initSideNav() {
  const nav = $("[data-side-nav]");
  if (!nav) return;

  const inner = nav.firstElementChild;
  const links = $$("a[href^='#']", nav);
  const sections = links.map((link) => $(link.getAttribute("href")));
  const blockers = $$("[data-hide-side-nav]");

  onFrame(() => {
    const line = window.innerHeight * 0.45;
    let current = 0;
    let bestTop = -Infinity;

    sections.forEach((section, i) => {
      if (!section) return;
      const top = section.getBoundingClientRect().top;
      if (top < line && top > bestTop) {
        bestTop = top;
        current = i;
      }
    });
    links.forEach((link, i) => link.classList.toggle("is-active", i === current));

    const box = inner.getBoundingClientRect();
    const covered = blockers.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top < box.bottom && r.bottom > box.top;
    });
    nav.classList.toggle("is-hidden", covered);
  });
}
