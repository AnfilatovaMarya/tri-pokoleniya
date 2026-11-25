/* Кнопка помощника («живое облако»): открывает голосового помощника и мессенджеры,
   закрывается кликом мимо или Esc */

import { $ } from "../utils/dom.js";
import { showToast } from "./toast.js";

export function initMessenger() {
  const root = $("[data-messenger]");
  const toggle = $("[data-messenger-toggle]");
  if (!root || !toggle) return;

  const setOpen = (open) => {
    root.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!root.classList.contains("is-open"));
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-messenger]")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  // голосовой помощник — пока только визуально
  $("[data-voice-assistant]", root)?.addEventListener("click", () => {
    showToast("Голосовой помощник скоро появится — он поможет записаться к врачу и найти нужное на сайте", 4200);
  });
}
