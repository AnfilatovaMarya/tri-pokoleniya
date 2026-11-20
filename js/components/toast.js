/* Всплывающее уведомление */

import { $ } from "../utils/dom.js";

let timer;

export function showToast(html, duration = 3200) {
  const toast = $("[data-toast]");
  if (!toast) return;
  toast.innerHTML = html;
  toast.classList.add("is-visible");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("is-visible"), duration);
}
