/* Клик по направлению / центру / врачу подставляет направление в форму записи */

import { $ } from "../utils/dom.js";

export function initDirectionPrefill() {
  const select = $("[data-direction-select]");
  if (!select) return;

  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-direction]");
    if (!link) return;
    const option = [...select.options].find((o) => o.text === link.dataset.direction);
    if (option) select.value = option.value || option.text;
  });
}
