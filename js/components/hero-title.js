/*
  Варианты заголовка первого экрана — для выбора заказчиком.
  Обычная ссылка — «Семейная клиника нового стандарта».
  Ссылка с ?v=2 — «Три поколения» — семейная клиника нового стандарта (две строки)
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
}
