/* Видео первого экрана: кнопка звука */

import { $ } from "../utils/dom.js";

export function initHeroVideo() {
  const video = $("[data-hero-video]");
  const toggle = $("[data-sound-toggle]");
  if (!video || !toggle) return;

  toggle.addEventListener("click", () => {
    video.muted = !video.muted;
    const on = !video.muted;
    toggle.classList.toggle("is-on", on);
    toggle.setAttribute("aria-label", on ? "Выключить звук" : "Включить звук");
    if (on) video.play().catch(() => {});
  });
}
