/*
  Анимация SVG-помощника на экране «Помощь по сервису с AI».
  Перенесено из white-visor.html: взгляд следует за курсором по всей странице,
  оболочка и блики упруго тянутся при наведении, улыбка не деформируется,
  моргание выполняется CSS. При prefers-reduced-motion фигура статична.
*/

export function initAiVisor(scope = document) {
  const svg = scope.querySelector("[data-ai-visor]");
  if (!svg) return;

  const motion = svg.querySelector("[data-motion]");
  const body = svg.querySelector("[data-body]");
  const light = svg.querySelector("[data-light]");
  const visor = svg.querySelector("[data-visor]");
  const gaze = svg.querySelector("[data-gaze]");
  if (!motion || !body || !light || !visor || !gaze) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const outline = svg.querySelector("[data-outline]");
  const flexiblePaths = [outline, ...svg.querySelectorAll("[data-flex-highlight]")]
    .filter(Boolean)
    .map((element) => {
      const rest = element.getAttribute("d");
      const parts = rest.split(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g);
      const points = [];
      for (let i = 1; i < parts.length; i += 3) {
        points.push([Number(parts[i]), Number(parts[i + 1])]);
      }
      const commands = parts.filter((_, index) => index % 3 === 0);
      return { element, rest, points, commands };
    });

  const target = { x: 0, y: 0, hover: 0 };
  const flow = { x: 0, y: 0, hover: 0 };
  const look = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const velocity = { x: 0, y: 0 };
  const gel = { x: 0, y: 0 };
  const gelVelocity = { x: 0, y: 0 };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  let elapsed = 0;
  let previous = 0;
  let request = 0;
  let running = false;
  let inView = true;

  function aim(event) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    target.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2.8, -1, 1);
    target.y = clamp(((event.clientY - rect.top) / rect.height - 0.49) * 2.8, -1, 1);
    target.hover = Number(body.contains(event.target));
  }

  function release() {
    target.x = target.y = target.hover = 0;
  }

  window.addEventListener("pointermove", aim, { passive: true });
  body.addEventListener("pointerdown", aim);
  document.documentElement.addEventListener("pointerleave", release);
  window.addEventListener("blur", release);
  window.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") release();
  });
  window.addEventListener("pointercancel", release);

  /* Клик по помощнику — мягкая плавная вибрация */
  let reacting = false;
  body.addEventListener("click", () => {
    if (reacting || reduce.matches) return;
    reacting = true;
    const shake = svg.animate(
      [
        { transform: "translateX(0) rotate(0deg)" },
        { transform: "translateX(-9px) rotate(-1.2deg)", offset: 0.1 },
        { transform: "translateX(8px) rotate(1.05deg)", offset: 0.26 },
        { transform: "translateX(-6px) rotate(-0.8deg)", offset: 0.42 },
        { transform: "translateX(4.5px) rotate(0.6deg)", offset: 0.58 },
        { transform: "translateX(-3px) rotate(-0.4deg)", offset: 0.74 },
        { transform: "translateX(1.5px) rotate(0.2deg)", offset: 0.88 },
        { transform: "translateX(0) rotate(0deg)" }
      ],
      { duration: 900, easing: "ease-in-out" }
    );
    shake.finished.catch(() => {}).then(() => { reacting = false; });
    // хитрый прищур на время вибрации
    const eyes = svg.querySelectorAll("[data-eye]");
    eyes.forEach((eye) => eye.classList.add("is-squint"));
    setTimeout(() => eyes.forEach((eye) => eye.classList.remove("is-squint")), 920);
  });

  function frame(now) {
    if (!running) return;

    const dt = previous ? Math.min((now - previous) / 1000, 0.034) : 0;
    previous = now;
    elapsed += dt;
    const ease = (value, goal, speed) => value + (goal - value) * (1 - Math.exp(-dt * speed));

    flow.x = ease(flow.x, target.x, 3.5);
    flow.y = ease(flow.y, target.y, 3.5);
    flow.hover = ease(flow.hover, target.hover, 4);
    for (const axis of ["x", "y"]) {
      look[axis] = ease(look[axis], target[axis], 10);
      velocity[axis] += ((flow[axis] - lean[axis]) * 74 - velocity[axis] * 11) * dt;
      lean[axis] += velocity[axis] * dt;

      // Поверхность следует за мягкой пружиной — деформация запаздывает за курсором.
      const pull = target[axis] * target.hover;
      gelVelocity[axis] += ((pull - gel[axis]) * 37 - gelVelocity[axis] * 5.7) * dt;
      gel[axis] += gelVelocity[axis] * dt;
    }

    const float = Math.sin(elapsed * 1.3);
    const pull = Math.min(1.25, Math.hypot(gel.x, gel.y));
    const axisX = pull ? gel.x / pull : 0;
    const axisY = pull ? gel.y / pull : 0;
    function deform(x, y) {
      const px = (x - 627) / 433;
      const py = (y - 617) / 410;
      const facing = px * axisX + py * axisY;
      const bulge = 48 * pull * Math.max(0, facing) ** 2.5;
      const squeeze = 12 * pull * (1 - Math.min(1, Math.abs(facing)));
      const ripple = Math.sin(elapsed * 1.15 + Math.atan2(py, px) * 3) * (7 * pull);
      const dx = px * (bulge - squeeze + ripple);
      const dy = py * (bulge - squeeze + ripple);
      return `${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}`;
    }

    for (const { element, points, commands } of flexiblePaths) {
      const path = points.reduce((result, [x, y], index) => result + deform(x, y) + commands[index + 1], commands[0]);
      element.setAttribute("d", path);
    }

    motion.setAttribute("transform", `translate(${(lean.x * 17).toFixed(2)} ${(lean.y * 14 + 5 * float).toFixed(2)}) rotate(${(lean.x * 2.3).toFixed(2)} 627 620)`);
    light.setAttribute("transform", `translate(${(flow.x * 19 + gel.x * 14 + 10 * float).toFixed(2)} ${(flow.y * 16 + gel.y * 14).toFixed(2)})`);
    visor.setAttribute("transform", `translate(${(flow.x * 12).toFixed(2)} ${(flow.y * 9).toFixed(2)})`);
    // Глаза и рот — единое лицо: сдвигаются и слегка поворачиваются к курсору.
    const faceTurn = gaze.hasAttribute("data-face-turn") ? ` rotate(${(look.x * 4).toFixed(2)} 627 600)` : "";
    gaze.setAttribute("transform", `translate(${(look.x * 24).toFixed(2)} ${(look.y * 17).toFixed(2)})${faceTurn}`);

    request = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce.matches || !inView || document.hidden) return;
    running = true;
    previous = 0;
    request = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(request);
  }

  function updateMotion() {
    stop();
    if (reduce.matches) {
      flexiblePaths.forEach(({ element, rest }) => element.setAttribute("d", rest));
      [motion, light, visor, gaze].forEach((part) => part.removeAttribute("transform"));
      return;
    }
    start();
  }

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) start();
    else stop();
  }, { rootMargin: "120px 0px" }).observe(svg);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  reduce.addEventListener("change", updateMotion);
  updateMotion();
}
