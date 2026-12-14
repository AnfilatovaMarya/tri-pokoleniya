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
  const primaryCards = () => [...track.children].filter((card) => !card.classList.contains("generations__item--minor"));
  const currentIndex = () => {
    const cards = primaryCards();
    return cards.reduce((nearest, card, index) => {
      const nearestDistance = Math.abs(cards[nearest].offsetLeft - track.scrollLeft);
      const cardDistance = Math.abs(card.offsetLeft - track.scrollLeft);
      return cardDistance < nearestDistance ? index : nearest;
    }, 0);
  };

  const move = (direction) => {
    const cards = primaryCards();
    const index = currentIndex();
    if (direction < 0 && index === 1) {
      track.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    const target = cards[index + direction];
    if (target) track.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
  };

  const update = () => {
    const cards = primaryCards();
    const index = currentIndex();
    if (prev) prev.classList.toggle("is-hidden", index <= 0);
    if (next) next.disabled = index >= cards.length - 1;
  };

  prev?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
