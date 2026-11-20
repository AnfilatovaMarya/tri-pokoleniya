/* Анимации появления при прокрутке: добавляет .is-visible элементам с data-reveal / data-split */

import { $$ } from "../utils/dom.js";

export function initReveal() {
  const targets = $$("[data-reveal], [data-split]").filter(
    (el) => !el.closest("#hero") && !el.classList.contains("is-visible"),
  );

  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
  );

  targets.forEach((el) => observer.observe(el));
}
