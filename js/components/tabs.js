/*
  Вкладки (сейчас — направления: взрослое / детское отделение).
  Ссылки с data-tab-link="kids" в шапке тоже переключают вкладку.
*/

import { $, $$ } from "../utils/dom.js";

export function initTabs() {
  $$("[data-tabs]").forEach((root) => {
    const tabs = $$("[data-tab]", root);
    const panels = $$("[data-tab-panel]", root);
    const indicator = $(".tabs__indicator", root);

    const moveIndicator = (tab) => {
      if (!indicator || !tab) return;
      indicator.style.left = `${tab.offsetLeft}px`;
      indicator.style.width = `${tab.offsetWidth}px`;
    };

    const select = (name) => {
      tabs.forEach((tab) => {
        const active = tab.dataset.tab === name;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active) moveIndicator(tab);
      });
      panels.forEach((panel) => {
        const active = panel.dataset.tabPanel === name;
        panel.hidden = !active;
        // содержимое с data-tab-animate плавно появляется при каждом показе вкладки
        const list = panel.querySelector("[data-tab-animate]");
        if (list) {
          list.classList.remove("is-shown");
          if (active) requestAnimationFrame(() => requestAnimationFrame(() => list.classList.add("is-shown")));
        }
      });
    };

    tabs.forEach((tab) => tab.addEventListener("click", () => select(tab.dataset.tab)));

    // стрелки влево/вправо по вкладкам
    root.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      select(next.dataset.tab);
    });

    $$("[data-tab-link]").forEach((link) => {
      link.addEventListener("click", () => select(link.dataset.tabLink));
    });

    // задержка появления элементов по порядку (используется в CSS как var(--tab-delay))
    $$("[data-tab-animate]", root).forEach((list) => {
      [...list.children].forEach((item, i) => item.style.setProperty("--tab-delay", `${i * 30}ms`));
    });

    const current = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    const syncIndicator = () => moveIndicator(tabs.find((t) => t.getAttribute("aria-selected") === "true"));
    window.addEventListener("load", syncIndicator);
    window.addEventListener("resize", syncIndicator);
    moveIndicator(current);
  });
}
