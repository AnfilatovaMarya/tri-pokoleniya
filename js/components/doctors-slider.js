/*
  Слайдер врачей (десктоп): четыре позиции data-slot="0…3".
  Стрелки сдвигают карточки по кругу, клик по маленькой карточке делает её главной.
  Количество карточек может быть любым ≥ 2: позиции 1–3 показывают следующие по очереди,
  остальные получают data-slot="hidden" (стили для скрытых — в doctors.css при необходимости).
*/

import { $, $$ } from "../utils/dom.js";
import { isDesktop } from "../utils/media.js";

export function initDoctorsSlider() {
  const slider = $("[data-doctors-slider]");
  if (!slider) return;

  const cards = $$(".doctor-card", slider);
  const total = cards.length;
  let current = 0;

  const render = () => {
    cards.forEach((card, i) => {
      const slot = (i - current + total) % total;
      card.dataset.slot = slot <= 3 ? String(slot) : "hidden";
    });
  };

  $("[data-slider-next]", slider)?.addEventListener("click", () => {
    current = (current + 1) % total;
    render();
  });

  $("[data-slider-prev]", slider)?.addEventListener("click", () => {
    current = (current - 1 + total) % total;
    render();
  });

  slider.addEventListener("click", (e) => {
    if (!isDesktop() || e.target.closest("a")) return;
    const card = e.target.closest(".doctor-card");
    if (!card || card.dataset.slot === "0") return;
    current = cards.indexOf(card);
    render();
  });

  render();
}
