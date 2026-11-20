/*
  Модальные окна.
  Открыть:  любой элемент с data-modal-open="id-окна"
  Закрыть:  [data-modal-close], клик по фону, Esc
  Для видео (.modal--video) ролик подгружается из data-src при первом открытии.
*/

import { $, $$ } from "../utils/dom.js";

let lastFocused = null;

function open(modal) {
  lastFocused = document.activeElement;
  modal.classList.add("is-open");
  document.body.classList.add("is-locked");

  const video = $("video", modal);
  if (video) {
    if (!video.src && video.dataset.src) video.src = video.dataset.src;
    video.currentTime = 0;
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  }

  setTimeout(() => $("[data-modal-close]", modal)?.focus({ preventScroll: true }), 50);
}

function close(modal) {
  modal.classList.remove("is-open");
  document.body.classList.remove("is-locked");
  $("video", modal)?.pause();
  lastFocused?.focus?.({ preventScroll: true });
}

export function initModals() {
  const modals = $$("[data-modal]");
  if (!modals.length) return;

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-modal-open]");
    if (!trigger) return;
    const modal = document.getElementById(trigger.dataset.modalOpen);
    if (!modal) return;
    e.preventDefault();
    open(modal);
  });

  // открытие с клавиатуры для элементов-не-кнопок (role="button")
  document.addEventListener("keydown", (e) => {
    const trigger = e.target.closest?.("[data-modal-open][role='button']");
    if (trigger && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      trigger.click();
    }
    if (e.key === "Escape") modals.filter((m) => m.classList.contains("is-open")).forEach(close);
  });

  modals.forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-modal-close]")) close(modal);
    });
  });
}
