/*
  Варианты заголовка первого экрана — для выбора заказчиком.
  Обычная ссылка — «Семейная клиника нового стандарта».
  Ссылка с ?v=2 — тот же заголовок плюс третья строка «Три поколения»
  (разметка второго варианта лежит в template[data-hero-title-alt] рядом с h1).
  Запускается первым, до типографа и анимаций появления.
*/

import { $ } from "../utils/dom.js";

export function initHeroTitle() {
  if (new URLSearchParams(window.location.search).get("v") !== "2") return;
  const title = $(".hero__title");
  const alt = $("[data-hero-title-alt]");
  if (!title || !alt) return;
  title.innerHTML = alt.innerHTML;
  title.closest(".hero")?.classList.add("hero--title-long");
  document.documentElement.classList.add("is-hero-title-long"); // боковое меню начинается ниже
}
