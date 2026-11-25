/*
  Оптическое выравнивание крупных заголовков по линиям сетки (десктоп).
  У каждой буквы есть собственный отступ слева (side bearing): у «Ц», «Н», «В» он
  крупнее, у «У», «К» — меньше. Из-за этого заголовок кегля 80–100px визуально
  отходит от линии на 3–7px. Скрипт измеряет отступ первой буквы каждой строки
  (canvas measureText → actualBoundingBoxLeft) и сдвигает строку так, чтобы рисунок
  буквы стоял вплотную к линии (1px справа от неё).
  Работает для любых текстов из админки; на телефоне сдвиги снимаются.
*/

import { $$ } from "../utils/dom.js";
import { desktopQuery } from "../utils/media.js";

const SELECTOR = "[data-optical]";
const GAP = 0.5; // px: рисунок первой буквы встаёт вплотную к линии

const ctx = document.createElement("canvas").getContext("2d");

function bearing(el, char) {
  const cs = getComputedStyle(el);
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(char);
  // actualBoundingBoxLeft < 0, когда рисунок начинается правее точки начала строки
  return -m.actualBoundingBoxLeft;
}

function lines(title) {
  const split = $$(".split-line", title);
  return split.length ? split : [title];
}

function apply() {
  const on = desktopQuery.matches;
  $$(SELECTOR).forEach((title) => {
    lines(title).forEach((line) => {
      line.style.marginLeft = "";
      if (!on) return;
      const char = line.textContent.trim().charAt(0);
      if (!char) return;
      const shift = GAP - bearing(line, char);
      if (Math.abs(shift) > 0.3) line.style.marginLeft = `${shift.toFixed(2)}px`;
    });
  });
}

export function initOpticalAlign() {
  if (!$$(SELECTOR).length) return;
  const run = () => requestAnimationFrame(apply);
  (document.fonts?.ready ?? Promise.resolve()).then(run);
  desktopQuery.addEventListener("change", run);
  window.addEventListener("resize", run);
}
