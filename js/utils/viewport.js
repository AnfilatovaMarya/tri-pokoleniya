/*
  Передаёт в CSS ширину полосы прокрутки (--scrollbar),
  чтобы десктопный rem считался от ширины без неё и вёрстка
  не вылезала за край окна.
*/

export function initViewport() {
  const root = document.documentElement;

  const update = () => {
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.setProperty("--scrollbar", `${scrollbar}px`);
  };

  update();
  window.addEventListener("resize", update);
}
