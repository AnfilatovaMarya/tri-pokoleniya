/*
  Экран «Помощь по сервису с AI».
  — Большая стеклянная сфера (WebGL, ai-sphere.js) рисуется только пока экран виден;
    содержимое сферы поворачивается вслед за курсором.
  — Плашки-возможности [.assistant-card] медленно плавают и сдвигаются за курсором
    (data-depth — сила сдвига). Двигаем через CSS-свойство translate,
    чтобы не мешать анимации появления (transform).
  — Вопрос помощнику [data-assistant-form]: Enter открывает меню помощника в углу экрана.
    Микрофон [data-assistant-mic] — голосовой ввод через Web Speech API (Chrome, Safari);
    где его нет — просто ставит курсор в поле. Теги-симптомы [data-assistant-tag] подставляют текст в поле.
*/

import { $, $$ } from "../utils/dom.js";
import { reducedMotion, isDesktop } from "../utils/media.js";
import { createSphere } from "./ai-sphere.js";

export function initAssistant() {
  const stage = $("[data-assistant]");
  if (!stage) return;

  initAsk(stage);

  if (reducedMotion.matches) return;

  const sphereBox = $(".assistant__sphere", stage);
  const canvas = $("[data-assistant-sphere]", stage);
  const cards = $$(".assistant-card", stage).map((el, i) => ({
    el,
    depth: parseFloat(el.dataset.depth || "1"),
    ph: i * 1.7,
    x: 0,
    y: 0,
  }));

  let sphere = null;
  let visible = false;
  let running = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !sphere && canvas) {
      // большая сфера — без повышенной плотности пикселей, ей это не нужно
      sphere = createSphere(canvas, { maxDpr: 1.25 });
      if (sphere) sphereBox.classList.add("is-live");
    }
    if (visible && !running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }, { rootMargin: "100px 0px" }).observe(stage);

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    mouse.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => { mouse.tx = 0; mouse.ty = 0; });

  let last = performance.now();
  let clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    if (sphere) sphere.draw(clock * 0.9, mouse.x * 0.5, -mouse.y * 0.5);

    const desk = isDesktop();
    cards.forEach((c) => {
      const fx = desk ? Math.sin(clock * 0.6 + c.ph) * 4 : 0;
      const fy = Math.sin(clock * 0.8 + c.ph * 1.3) * 6;
      const tx = fx + (desk ? mouse.x * 14 * c.depth : 0);
      const ty = fy + (desk ? mouse.y * 10 * c.depth : 0);
      c.x += (tx - c.x) * 0.12;
      c.y += (ty - c.y) * 0.12;
      c.el.style.translate = `${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`;
    });

    if (visible) requestAnimationFrame(frame);
    else running = false;
  }
}

/* ---------- вопрос помощнику ---------- */
function openHelper() {
  const root = $("[data-messenger]");
  if (root && !root.classList.contains("is-open")) $("[data-messenger-toggle]")?.click();
}

function initAsk(stage) {
  const form = $("[data-assistant-form]", stage);
  const input = $("[data-assistant-input]", stage);
  const mic = $("[data-assistant-mic]", stage);
  const tags = $$("[data-assistant-tag]", stage);
  if (!form || !input) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    openHelper();
  });

  tags.forEach((tag) => {
    tag.addEventListener("click", () => {
      tags.forEach((t) => t.classList.toggle("is-active", t === tag));
      input.value = tag.textContent.trim();
      input.focus();
    });
  });

  input.addEventListener("input", () => tags.forEach((t) => t.classList.remove("is-active")));

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;

  mic?.addEventListener("click", () => {
    if (!Recognition) {
      input.focus();
      return;
    }
    if (rec) {
      rec.stop();
      return;
    }
    rec = new Recognition();
    rec.lang = "ru-RU";
    rec.interimResults = true;
    rec.onresult = (e) => {
      input.value = [...e.results].map((r) => r[0].transcript).join(" ");
    };
    rec.onend = () => {
      mic.classList.remove("is-listening");
      rec = null;
      if (input.value.trim()) input.focus();
    };
    mic.classList.add("is-listening");
    try {
      rec.start();
    } catch {
      mic.classList.remove("is-listening");
      rec = null;
    }
  });
}
