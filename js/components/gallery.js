/*
  Галерея интерьера во всплывающем окне (#modal-gallery).
  Открытие и закрытие — общий js/components/modal.js (data-modal-open / data-modal-close).
  Здесь: переключение фото (стрелки, миниатюры, клавиши ← →, свайп), подпись и счётчик.
  Картинки подгружаются при первом открытии (data-src → src).
*/

import { $, $$ } from "../utils/dom.js";

export function initGallery() {
  $$("[data-gallery]").forEach((root) => {
    const modal = root.closest("[data-modal]");
    const slides = $$("[data-gallery-slide]", root);
    const thumbs = $$("[data-gallery-thumb]", root);
    const count = $("[data-gallery-count]", root);
    const title = $("[data-gallery-title]", root);
    const text = $("[data-gallery-text]", root);
    const total = slides.length;
    let index = 0;
    let loaded = false;

    const pad = (n) => String(n).padStart(2, "0");

    const load = () => {
      if (loaded) return;
      loaded = true;
      $$("img[data-src]", root).forEach((img) => { img.src = img.dataset.src; });
    };

    const show = (i) => {
      index = (i + total) % total;
      slides.forEach((s, k) => {
        s.classList.toggle("is-active", k === index);
        s.setAttribute("aria-hidden", String(k !== index));
      });
      thumbs.forEach((t, k) => t.classList.toggle("is-active", k === index));
      thumbs[index]?.scrollIntoView({ block: "nearest", inline: "nearest" });
      count.textContent = `${pad(index + 1)} / ${pad(total)}`;
      title.textContent = thumbs[index]?.dataset.title || "";
      text.textContent = thumbs[index]?.dataset.text || "";
    };

    // открытие: подгрузить фото, начать с первого
    document.addEventListener("click", (e) => {
      if (modal && e.target.closest(`[data-modal-open="${modal.id}"]`)) {
        load();
        show(0);
      }
    });

    $("[data-gallery-prev]", root)?.addEventListener("click", () => show(index - 1));
    $("[data-gallery-next]", root)?.addEventListener("click", () => show(index + 1));
    thumbs.forEach((t, k) => t.addEventListener("click", () => show(k)));

    document.addEventListener("keydown", (e) => {
      if (!modal?.classList.contains("is-open")) return;
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });

    // свайп
    const stage = $("[data-gallery-stage]", root);
    let sx = null;
    stage?.addEventListener("pointerdown", (e) => { sx = e.clientX; });
    stage?.addEventListener("pointerup", (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    });
  });
}
