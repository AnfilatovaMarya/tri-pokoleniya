/* Видео в карточках поколений: играют, пока видны; при наведении — с начала */

import { $$ } from "../utils/dom.js";

export function initGenerations() {
  const cards = $$("[data-gen-card]");
  if (!cards.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) target.play().catch(() => {});
        else target.pause();
      });
    },
    { threshold: 0.25 },
  );

  cards.forEach((card) => {
    const video = card.querySelector("video");
    if (!video) return;
    observer.observe(video);
    card.addEventListener("mouseenter", () => {
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  });
}
