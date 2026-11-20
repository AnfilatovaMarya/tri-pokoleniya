/* Медиазапросы и единицы, общие для CSS и JS */

/* Десктопная раскладка (совпадает с брейкпоинтом 1100px в CSS) */
export const desktopQuery = window.matchMedia("(min-width: 1100px)");
export const isDesktop = () => desktopQuery.matches;

/* Пользователь просит меньше анимаций */
export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Размер 1rem в пикселях (на десктопе зависит от ширины окна) */
export function remToPx(value) {
  return value * parseFloat(getComputedStyle(document.documentElement).fontSize);
}
