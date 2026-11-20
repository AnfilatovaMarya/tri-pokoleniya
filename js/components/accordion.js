/* Частые вопросы: в аккордеоне на <details> одновременно открыт только один пункт */

import { $$ } from "../utils/dom.js";

export function initAccordion() {
  $$("[data-accordion]").forEach((root) => {
    const items = $$("details", root);
    items.forEach((item) => {
      item.addEventListener("toggle", () => {
        if (!item.open) return;
        items.forEach((other) => {
          if (other !== item) other.open = false;
        });
      });
    });
  });
}
