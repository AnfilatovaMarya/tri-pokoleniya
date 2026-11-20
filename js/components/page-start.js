/*
  Старт страницы: включает анимации первого экрана и запускает
  появление блоков при прокрутке, как только загрузился шрифт.
*/

import { $, $$ } from "../utils/dom.js";

export function initPageStart({ onReady } = {}) {
  const video = $("[data-hero-video]");

  const start = () => {
    document.body.classList.add("is-ready");

    // первый экран появляется по очереди
    $$("#hero [data-split], #hero [data-reveal]").forEach((el, i) => {
      setTimeout(() => el.classList.add("is-visible"), 100 + i * 70);
    });

    video?.play().catch(() => {});
    onReady?.();
  };

  // ждём шрифт, но не дольше 1 секунды
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]).then(start);
}
