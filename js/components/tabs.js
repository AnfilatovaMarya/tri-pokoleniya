/*
  Вкладки (направления: взрослое / детское отделение).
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
        const list = panel.querySelector(".directions__list");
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

    // плавное появление строк при переключении
    $$(".directions__list .list-row", root).forEach((row, i) => {
      row.style.transitionDelay = `${(i % 15) * 30}ms`;
    });

    const current = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    const syncIndicator = () => moveIndicator(tabs.find((t) => t.getAttribute("aria-selected") === "true"));
    window.addEventListener("load", syncIndicator);
    window.addEventListener("resize", syncIndicator);
    moveIndicator(current);
  });
}
