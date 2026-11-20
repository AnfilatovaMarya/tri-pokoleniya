/* Короткие помощники для работы с DOM */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Десктопная раскладка (совпадает с брейкпоинтом в CSS) */
export const desktopQuery = window.matchMedia("(min-width: 1100px)");
export const isDesktop = () => desktopQuery.matches;

/* Пользователь просит меньше анимаций */
export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Подписка на кадр анимации; возвращает функцию отписки */
const frameCallbacks = new Set();
let frameRunning = false;

function tick() {
  frameCallbacks.forEach((cb) => cb());
  requestAnimationFrame(tick);
}

export function onFrame(callback) {
  frameCallbacks.add(callback);
  if (!frameRunning) {
    frameRunning = true;
    requestAnimationFrame(tick);
  }
  return () => frameCallbacks.delete(callback);
}

/* Смещение под фиксированную шапку при прокрутке к якорю */
export function headerOffset() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return isDesktop() ? rem * 11 : 70;
}

/* Размер 1rem в пикселях (на десктопе зависит от ширины окна) */
export function remToPx(value) {
  return value * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

export function scrollToElement(target) {
  const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
  window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
}
