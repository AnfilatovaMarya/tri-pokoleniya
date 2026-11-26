/*
  Поиск в шапке: кнопка с лупой [data-search-open] раскрывает форму [data-header-search]
  на всю шапку, курсор сразу в поле. Закрыть — крестик [data-search-close], Esc или клик мимо шапки.
  Отправка — обычная форма на /search/?q=… (Битрикс: страница поиска или bitrix:search.title).
*/

import { $, $$ } from "../utils/dom.js";

export function initHeaderSearch() {
  const header = $("#header");
  const form = $("[data-header-search]");
  const openBtn = $("[data-search-open]");
  if (!header || !form || !openBtn) return;

  const input = $("input", form);
  const focusables = $$("input, button", form);

  function toggle(open) {
    header.classList.toggle("is-search-open", open);
    openBtn.setAttribute("aria-expanded", String(open));
    focusables.forEach((el) => { el.tabIndex = open ? 0 : -1; });
    if (open) setTimeout(() => input.focus({ preventScroll: true }), 120);
    else openBtn.focus({ preventScroll: true });
  }

  openBtn.addEventListener("click", () => toggle(true));
  $("[data-search-close]", form)?.addEventListener("click", () => toggle(false));

  form.addEventListener("submit", (e) => {
    if (!input.value.trim()) {
      e.preventDefault();
      input.focus();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-search-open")) toggle(false);
  });
  document.addEventListener("pointerdown", (e) => {
    if (header.classList.contains("is-search-open") && !header.contains(e.target)) toggle(false);
  });
}
