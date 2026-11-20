/*
  Кастомный курсор (только мышь, десктоп):
  — увеличивается над ссылками и кнопками;
  — над [data-cursor-play] превращается в кнопку «Play»;
  — над строками центров ([data-preview]) рядом показывается фото.
*/

import { $, $$ } from "../utils/dom.js";
import { isDesktop } from "../utils/media.js";
import { onFrame } from "../utils/frame.js";

export function initCursor() {
  if (!window.matchMedia("(pointer: fine)").matches) return;

  const cursor = $("[data-cursor]");
  const preview = $("[data-cursor-preview]");
  if (!cursor) return;

  // фото для превью собираются из data-preview строк центров
  const previewTargets = $$("[data-preview]");
  const images = previewTargets.map((el) => {
    const img = new Image();
    img.src = el.dataset.preview;
    img.alt = "";
    preview?.appendChild(img);
    return img;
  });

  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;
  let previewX = -100;
  let previewY = -100;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.classList.add("is-active");
  });

  document.addEventListener("mouseover", (e) => {
    const target = e.target;
    const play = target.closest("[data-cursor-play]");
    cursor.classList.toggle("is-play", Boolean(play));
    cursor.classList.toggle("is-hover", !play && Boolean(target.closest("a, button, label, summary, .gen-card")));

    const row = target.closest("[data-preview]");
    const index = previewTargets.indexOf(row);
    if (preview) {
      preview.classList.toggle("is-visible", index >= 0 && isDesktop());
      images.forEach((img, i) => img.classList.toggle("is-current", i === index));
    }
  });

  onFrame(() => {
    cursorX += (mouseX - cursorX) * 0.22;
    cursorY += (mouseY - cursorY) * 0.22;
    cursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;

    if (preview) {
      previewX += (mouseX - previewX) * 0.1;
      previewY += (mouseY - previewY) * 0.1;
      preview.style.transform = `translate(${previewX + 24}px, ${previewY - 100}px)`;
    }
  });
}
