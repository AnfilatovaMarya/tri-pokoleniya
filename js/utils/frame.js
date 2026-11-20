/*
  Общий цикл requestAnimationFrame.
  Компоненты, которым нужно что-то пересчитывать каждый кадр (шапка, параллакс, курсор…),
  подписываются через onFrame — работает один цикл на всю страницу.
*/

const frameCallbacks = new Set();
let frameRunning = false;

function tick() {
  frameCallbacks.forEach((cb) => cb());
  requestAnimationFrame(tick);
}

/* Подписка на кадр анимации; возвращает функцию отписки */
export function onFrame(callback) {
  frameCallbacks.add(callback);
  if (!frameRunning) {
    frameRunning = true;
    requestAnimationFrame(tick);
  }
  return () => frameCallbacks.delete(callback);
}
