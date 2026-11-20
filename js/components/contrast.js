/* Версия для слабовидящих: ч/б и повышенный контраст. Выбор запоминается. */

import { $$ } from "../utils/dom.js";
import { showToast } from "./toast.js";

const KEY = "tri-pokoleniya:contrast";

function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function save(on) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* хранилище недоступно — не страшно */
  }
}

export function initContrast() {
  const root = document.documentElement;
  const toggles = $$("[data-contrast-toggle]");
  if (!toggles.length) return;

  root.classList.toggle("is-high-contrast", read());

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = root.classList.toggle("is-high-contrast");
      save(on);
      document.body.classList.remove("is-menu-open");
      showToast(on ? "Версия для слабовидящих <b>включена</b>" : "Обычная версия");
    });
  });
}
