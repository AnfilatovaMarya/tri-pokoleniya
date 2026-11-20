/* «Магнитные» кнопки: слегка тянутся за курсором (data-magnetic) */

import { $$ } from "../utils/dom.js";
import { isDesktop } from "../utils/media.js";

export function initMagnetic() {
  $$("[data-magnetic]").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      if (!isDesktop()) return;
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - rect.left - rect.width / 2;
      const dy = e.clientY - rect.top - rect.height / 2;
      el.style.transform = `translate(${dx * 0.18}px, ${dy * 0.18}px)`;
    });

    el.addEventListener("mouseleave", () => {
      el.style.transition = "transform .8s var(--ease)";
      el.style.transform = "";
      setTimeout(() => {
        el.style.transition = "";
      }, 800);
    });
  });
}
