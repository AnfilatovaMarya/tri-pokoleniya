/*
  Параллакс фото при прокрутке:
  data-parallax="0.12"       — фото сдвигается внутри рамки
  data-parallax-zoom         — лёгкий сдвиг с увеличением (видеотур)
  data-parallax-zoom-out     — фото плавно отдаляется до полного кадра (широкий баннер)
*/

import { $$ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";
import { onFrame } from "../utils/frame.js";

const inView = (rect) => rect.bottom > 0 && rect.top < window.innerHeight;

export function initParallax() {
  if (reducedMotion.matches) return;

  const shifts = $$("[data-parallax]");
  const zooms = $$("[data-parallax-zoom]");
  const zoomOuts = $$("[data-parallax-zoom-out]");
  if (!shifts.length && !zooms.length && !zoomOuts.length) return;

  onFrame(() => {
    const vh = window.innerHeight;

    shifts.forEach((img) => {
      const rect = img.parentElement.getBoundingClientRect();
      if (!inView(rect)) return;
      const k = (rect.top + rect.height / 2 - vh / 2) / vh;
      img.style.transform = `translateY(${-k * 100 * Number(img.dataset.parallax)}%)`;
    });

    zooms.forEach((img) => {
      const rect = img.parentElement.getBoundingClientRect();
      if (!inView(rect)) return;
      const k = (rect.top + rect.height / 2 - vh / 2) / vh;
      img.style.transform = `scale(1.15) translateY(${-k * 7}%)`;
    });

    zoomOuts.forEach((img) => {
      const rect = img.parentElement.getBoundingClientRect();
      if (!inView(rect)) return;
      const k = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      img.style.transform = `scale(${1.08 - k * 0.08})`;
    });
  });
}
