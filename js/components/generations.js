/* Видео в карточках поколений: играют, пока видны; при наведении — с начала.
   Мобильный слайдер карточек: стрелки листают ленту на одну карточку, на краях гаснут */

import { $, $$ } from "../utils/dom.js";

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

  const track = $("[data-gen-slider]");
  if (!track) return;

  const prev = $("[data-gen-prev]");
  const next = $("[data-gen-next]");
  const move = (direction) => {
    const cards = [...track.children];
    const current = track.scrollLeft;
    const target = direction > 0
      ? cards.find((card) => card.offsetLeft > current + 2)
      : cards.slice().reverse().find((card) => card.offsetLeft < current - 2);
    if (target) track.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
  };

  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.classList.toggle("is-hidden", track.scrollLeft <= 2);
    if (next) next.disabled = track.scrollLeft >= max;
  };

  prev?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
