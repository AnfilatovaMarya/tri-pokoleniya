/*
  «Три поколения» в составе ЦЭМ — схема здания по этажам.

  Рисует в <svg data-cem-svg> изометрическую стопку этажей:
  −1, 1, 2, 3, 5 — тонкие контуры, 4 этаж («Три поколения») — объёмный сиреневый с меткой.
  Список категорий [data-cem-cat] связан со схемой: открытая категория подсвечивает
  этажи и помещения, наведение на пункт [data-cem-place] — конкретное помещение.
  При движении мыши над схемой этажи расходятся с параллаксом.

  Координаты помещений — в системе плана здания (ось y вниз), как на странице «О центре».
*/

import { $, $$ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const NS = "http://www.w3.org/2000/svg";

/* ---------- геометрия здания ---------- */
const ARC = [[718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500]];
const BUILDING = [[75, 66], [700, 66], [718, 84], ...ARC, [458, 640], [450, 665], [262, 705], [245, 698], [66, 100]];
const CORE = [[290, 66], [400, 66], [400, 282], [330, 300], [290, 300]];
const TL = [[75, 66], [290, 66], [290, 300], [127, 300], [66, 100]];
const LW = [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]];

/* ---------- помещения: id совпадает с data-cem-place в разметке ---------- */
const PLACES = {
  parking: { f: -1, label: "Паркинг", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [330, 300], [400, 282], [555, 282], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [330, 520] },
  invitro: { f: 1, label: "Инвитро", poly: [[75, 66], [180, 66], [180, 235], [108, 235], [66, 100]] },
  optics: { f: 1, label: "Оптика", poly: [[180, 66], [290, 66], [290, 200], [180, 200]] },
  pharmacy: { f: 1, label: "Аптека", poly: [[400, 66], [555, 66], [555, 282], [400, 282]] },
  cafe: { f: 1, label: "Кафе", poly: [[555, 66], [700, 66], [718, 84], [718, 262], [700, 282], [640, 288], [585, 300], [555, 312]] },
  mrt: { f: 1, label: "МРТ-Эксперт", poly: LW, pin: [330, 590] },
  eye: { f: 2, label: "Офтальмология", poly: TL },
  lifemed: { f: 2, label: "LifeMed", poly: [[480, 66], [700, 66], [718, 84], [718, 180], [480, 180]] },
  cosmo: { f: 2, label: "Косметология", poly: [[400, 180], [718, 180], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [428, 452], [360, 430], [330, 300], [400, 282]], pin: [520, 250] },
  psy: { f: 2, label: "Психотерапия", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [360, 430], [428, 452], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [330, 560] },
  kidsdent: { f: 3, label: "Детская стоматология", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [330, 590] },
  rehab: { f: 5, label: "Реабилитация", poly: TL },
  play: { f: 5, label: "Детская зона", poly: [[400, 66], [560, 66], [560, 170], [400, 170]] },
  vrt: { f: 5, label: "ВРТ", poly: [[400, 170], [718, 170], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [400, 420], [330, 300], [400, 282]], pin: [540, 240] },
  tricho: { f: 5, label: "Трихология", poly: [[300, 410], [400, 420], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [340, 686], [300, 500]], pin: [370, 560] }
};

const FLOORS = [
  { id: -1, name: "−1", l: 0 },
  { id: 1, name: "1", l: 1 },
  { id: 2, name: "2", l: 2 },
  { id: 3, name: "3", l: 3 },
  { id: 4, name: "4", l: 4, ours: true },
  { id: 5, name: "5", l: 5 }
];

/* ---------- проекция ---------- */
const W = 560;
const H = 580;
const C = [392, 386];
const ANG = -0.42;
const TILT = 0.36;
const S = (W * 0.84) / 700;
const GAP = H * 0.122;
const BASE_Y = H - 0.5 * 380 * S * TILT - 8;

function proj([x, y], lvl, dz = 0) {
  const dx = x - C[0];
  const dy = y - C[1];
  const c = Math.cos(ANG);
  const s = Math.sin(ANG);
  return [W / 2 + (dx * c - dy * s) * S - 20, BASE_Y + (dx * s + dy * c) * S * TILT - lvl * GAP - dz];
}

const pts = (poly, lvl, dz) => poly.map((p) => proj(p, lvl, dz).map((v) => v.toFixed(1)).join(",")).join(" ");

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  parent.appendChild(node);
  return node;
}

/* центр масс многоугольника — точка для метки */
function centroid(poly) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const f = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += f;
    cx += (poly[j][0] + poly[i][0]) * f;
    cy += (poly[j][1] + poly[i][1]) * f;
  }
  return [cx / (3 * a), cy / (3 * a)];
}

function inside([x, y], poly) {
  let c = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const pa = poly[a];
    const pb = poly[b];
    if ((pa[1] > y) !== (pb[1] > y) && x < ((pb[0] - pa[0]) * (y - pa[1])) / (pb[1] - pa[1]) + pa[0]) c = !c;
  }
  return c;
}

/* 4 этаж — «Три поколения»: объёмная плита, фактура, ядро лифтов и метка */
function drawOurs(g, lvl) {
  const TH = 9;
  const BL = "#607ed8";
  const shadow = proj([400, 420], lvl);
  el("ellipse", { cx: shadow[0], cy: shadow[1] + 14, rx: W * 0.3, ry: W * 0.08, fill: "rgba(96,126,216,.09)", filter: "url(#cem-blur)" }, g);

  const top = BUILDING.map((p) => proj(p, lvl, TH));
  const bot = BUILDING.map((p) => proj(p, lvl));
  BUILDING.forEach((_, i) => {
    const j = (i + 1) % BUILDING.length;
    el("polygon", { points: [top[i], top[j], bot[j], bot[i]].map((q) => q.join(",")).join(" "), fill: "#f5f6fc", stroke: "#cdd4f1", "stroke-width": 0.7 }, g);
  });
  el("polygon", { points: pts(BUILDING, lvl, TH), fill: "#e2e7f8", stroke: BL, "stroke-width": 1.6, "stroke-linejoin": "round" }, g);

  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let k = 0; k < 70; k++) {
    const p = [70 + rnd() * 650, 66 + rnd() * 640];
    if (inside(p, BUILDING) && !inside(p, CORE)) {
      const d = proj(p, lvl, TH);
      el("circle", { cx: d[0].toFixed(1), cy: d[1].toFixed(1), r: 1.4, fill: "#a9b6e8" }, g);
    }
  }

  const CH = 20;
  const ct = CORE.map((p) => proj(p, lvl, TH + CH));
  const cb = CORE.map((p) => proj(p, lvl, TH));
  CORE.forEach((_, i) => {
    const j = (i + 1) % CORE.length;
    el("polygon", { points: [ct[i], ct[j], cb[j], cb[i]].map((q) => q.join(",")).join(" "), fill: "#f6f6f6", stroke: "#c3cbee", "stroke-width": 0.7 }, g);
  });
  el("polygon", { points: pts(CORE, lvl, TH + CH), fill: "#fff", stroke: "#b9c3ec", "stroke-width": 0.8 }, g);

  const pp = proj([470, 330], lvl, TH);
  const py = pp[1] - 34;
  el("line", { x1: pp[0], y1: pp[1], x2: pp[0], y2: py + 13, stroke: BL, "stroke-dasharray": "2 3", "stroke-width": 1.2 }, g);
  el("ellipse", { cx: pp[0], cy: pp[1], rx: 5, ry: 2.4, fill: "rgba(96,126,216,.35)" }, g);
  el("circle", { cx: pp[0], cy: py, r: 15, fill: "#fff", stroke: BL, "stroke-width": 2 }, g);
  el("path", { d: `M${pp[0] - 6} ${py}h12M${pp[0]} ${py - 6}v12`, stroke: BL, "stroke-width": 2.2, "stroke-linecap": "round" }, g);
  el("text", { x: pp[0] + 22, y: py + 6, class: "cem-ours__tag" }, g).textContent = "Три поколения";
}

function build(svg) {
  svg.textContent = "";
  el("defs", {}, svg).innerHTML = '<filter id="cem-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>';

  // пунктир лифта — связывает этажи
  const axis = el("g", { class: "cem-axis" }, svg);
  const lt = proj([345, 175], 5);
  const lb = proj([345, 175], 0);
  el("line", { x1: lt[0], y1: lt[1], x2: lb[0], y2: lb[1], stroke: "#c9d0d3", "stroke-dasharray": "2 4" }, axis);

  const floors = new Map();
  const rooms = new Map();
  const pins = new Map();

  FLOORS.forEach((f) => {
    const g = el("g", { class: "cem-floor" + (f.ours ? " cem-floor--ours" : ""), "data-floor": f.id }, svg);
    floors.set(f.id, g);

    if (f.ours) {
      drawOurs(g, f.l);
    } else {
      el("polygon", { class: "cem-floor__slab", points: pts(BUILDING, f.l) }, g);
      Object.entries(PLACES).forEach(([id, p]) => {
        if (p.f !== f.id) return;
        rooms.set(id, el("polygon", { class: "cem-room", points: pts(p.poly, f.l), "data-place": id }, g));
      });
    }

    // номер этажа слева, у самой левой точки контура
    const left = BUILDING.reduce((a, b) => (proj(b, f.l)[0] < proj(a, f.l)[0] ? b : a));
    const q = proj(left, f.l, f.ours ? 9 : 0);
    el("text", { class: "cem-floor__num", x: q[0] - 14, y: q[1] + 4, "text-anchor": "end" }, g).textContent = f.name;
  });

  // метки помещений — поверх своего этажа
  Object.entries(PLACES).forEach(([id, p]) => {
    const g = floors.get(p.f);
    const c = proj(p.pin || centroid(p.poly), FLOORS.find((f) => f.id === p.f).l);
    const pin = el("g", { class: "cem-pin", "data-place": id }, g);
    el("circle", { class: "cem-pin__dot", cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: 5 }, pin);
    el("text", { class: "cem-pin__label", x: (c[0] + 10).toFixed(1), y: (c[1] + 4).toFixed(1) }, pin).textContent = p.label;
    pins.set(id, pin);
  });

  // вписать схему: левый край — линия заголовка, без вылетов за область
  // (размытая тень 4 этажа в расчёт не входит — она мягко выходит за край)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  svg.querySelectorAll("polygon, text, circle, line").forEach((n) => {
    const b = n.getBBox();
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.width);
    y1 = Math.max(y1, b.y + b.height);
  });
  svg.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(1)).join(" "));
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");

  return { floors, rooms, pins, axis };
}

export function initCemMap() {
  const root = $("[data-cem-map]");
  const svg = $("[data-cem-svg]", root || document);
  if (!root || !svg) return;

  const { floors, rooms, pins, axis } = build(svg);
  const rows = $$("[data-cem-cat]", root);

  /* ---------- подсветка ---------- */
  const placesOf = (row) => $$("[data-cem-place]", row).map((li) => li.dataset.cemPlace);

  function highlight(row) {
    const ids = row ? placesOf(row) : [];
    const active = new Set(ids.map((id) => PLACES[id]?.f));
    floors.forEach((g, f) => g.classList.toggle("is-active", active.has(f)));
    rooms.forEach((r, id) => r.classList.toggle("is-on", ids.includes(id)));
    pins.forEach((p, id) => p.classList.toggle("is-on", ids.includes(id)));
    // если мест немного — подписи видны сразу, иначе по наведению
    const few = ids.length <= 3;
    ids.forEach((id) => pins.get(id)?.classList.toggle("is-hover", few));
  }

  function hoverPlace(id, on) {
    const row = rows.find((r) => r.classList.contains("is-open"));
    const few = row ? placesOf(row).length <= 3 : false;
    rooms.get(id)?.classList.toggle("is-hover", on);
    pins.get(id)?.classList.toggle("is-hover", on || few);
    $(`[data-cem-place="${id}"]`, root)?.classList.toggle("is-hover", on);
  }

  function open(row) {
    rows.forEach((r) => {
      const isIt = r === row;
      r.classList.toggle("is-open", isIt);
      $(".cem-acc__head", r).setAttribute("aria-expanded", String(isIt));
    });
    highlight(row);
  }

  rows.forEach((row) => {
    $(".cem-acc__head", row).addEventListener("click", () => {
      open(row.classList.contains("is-open") ? null : row);
    });
  });

  $$("[data-cem-place]", root).forEach((li) => {
    li.addEventListener("mouseenter", () => hoverPlace(li.dataset.cemPlace, true));
    li.addEventListener("mouseleave", () => hoverPlace(li.dataset.cemPlace, false));
  });

  // наведение на помещение на схеме подсвечивает пункт списка, клик — открывает его категорию
  rooms.forEach((r, id) => {
    r.addEventListener("mouseenter", () => {
      if (r.closest(".cem-floor.is-active") && r.classList.contains("is-on")) hoverPlace(id, true);
    });
    r.addEventListener("mouseleave", () => hoverPlace(id, false));
    r.addEventListener("click", () => {
      const row = rows.find((rw) => placesOf(rw).includes(id));
      if (row && !row.classList.contains("is-open")) open(row);
    });
    r.style.cursor = "pointer";
  });

  highlight(rows.find((r) => r.classList.contains("is-open")));

  /* ---------- параллакс: этажи расходятся вслед за мышью ---------- */
  if (reducedMotion.matches || !window.matchMedia("(hover: hover)").matches) return;

  const stage = svg.parentElement;
  const layers = [...floors.entries()].map(([f, g]) => ({ g, depth: FLOORS.find((x) => x.id === f).l - 2.5 }));
  layers.push({ g: axis, depth: 0 });
  const target = { x: 0, y: 0, s: 0 };
  const cur = { x: 0, y: 0, s: 0 };
  let raf = 0;

  function tick() {
    cur.x += (target.x - cur.x) * 0.08;
    cur.y += (target.y - cur.y) * 0.08;
    cur.s += (target.s - cur.s) * 0.08;
    layers.forEach(({ g, depth }) => {
      // чем выше этаж, тем сильнее сдвиг; при наведении стопка чуть раздвигается по вертикали
      const dx = cur.x * depth * 4;
      const dy = cur.y * depth * 3 - cur.s * depth * 6;
      g.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
    });
    const moving = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) + Math.abs(target.s - cur.s) > 0.001;
    raf = moving ? requestAnimationFrame(tick) : 0;
  }

  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    target.s = 1;
    kick();
  });

  stage.addEventListener("pointerleave", () => {
    target.x = 0;
    target.y = 0;
    target.s = 0;
    kick();
  });
}

/* Слайдер «Что такое ЦЭМ»: стрелки листают ленту на одну карточку, на краях гаснут */
export function initCemSlider() {
  const slider = $("[data-cem-slider]");
  const track = $("[data-cem-track]", slider || document);
  if (!slider || !track) return;

  const prev = $("[data-cem-prev]", slider);
  const next = $("[data-cem-next]", slider);
  const step = () => {
    const card = track.firstElementChild;
    return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : 300;
  };

  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max;
  };

  prev?.addEventListener("click", () => track.scrollBy({ left: -step() }));
  next?.addEventListener("click", () => track.scrollBy({ left: step() }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
