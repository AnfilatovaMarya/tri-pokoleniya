/*
  «Три поколения» в составе ЦЭМ — поэтажная схема.

  В <svg data-cem-svg> рисуется превью одного этажа в изометрии: плита, помещения,
  ядро (лифты, санузлы) и метки. Справа список этажей [data-cem-floor] — открытый этаж
  показывается на превью, по умолчанию 4-й («Три поколения»). Мышь над схемой — лёгкий параллакс.

  Координаты помещений — в системе плана здания (ось y вниз), как на странице «О центре».
*/

import { $, $$ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const NS = "http://www.w3.org/2000/svg";

/* ---------- геометрия здания ---------- */
const ARC = [[718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500]];
const BUILDING = [[75, 66], [700, 66], [718, 84], ...ARC, [458, 640], [450, 665], [262, 705], [245, 698], [66, 100]];
const CORES = [
  { poly: [[290, 66], [400, 66], [400, 282], [330, 300], [290, 300]], icon: "lift", pin: [345, 175] },
  { poly: [[240, 300], [330, 300], [300, 410], [240, 410]], icon: "wc", pin: [282, 356] }
];
const TL = [[75, 66], [290, 66], [290, 300], [127, 300], [66, 100]];
const LW = [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]];
const MID_TR = [[400, 66], [700, 66], [718, 84], ...ARC, [320, 500], [300, 410], [330, 300], [400, 282]];

/* ---------- этажи и помещения: id помещения = data-cem-place в разметке ---------- */
const FLOORS = {
  "5": [
    { id: "rehab", label: "Реабилитация", poly: TL },
    { id: "play", label: "Детская зона", poly: [[400, 66], [560, 66], [560, 170], [400, 170]] },
    { id: "onlog", label: "«Онлог»", poly: [[560, 66], [700, 66], [718, 84], [718, 170], [560, 170]] },
    { id: "vrt", label: "ВРТ", poly: [[400, 170], [718, 170], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [400, 420], [330, 300], [400, 282]], pin: [540, 240] },
    { id: "tricho", label: "Трихология", poly: [[300, 410], [400, 420], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [340, 686], [300, 500]], pin: [380, 560] },
    { id: "para", label: "Парамедицина", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [300, 500], [318, 600], [214, 600]], pin: [250, 480] },
    { id: "mrtoffice", label: "Офис МРТ-Эксперт", poly: [[214, 600], [318, 600], [340, 686], [262, 705], [245, 698]] }
  ],
  "4": [
    { id: "ours", label: "Три поколения", poly: BUILDING, pin: [500, 330], ours: true }
  ],
  "3": [
    { id: "office3", label: "Офисы", poly: TL },
    { id: "dent", label: "Стоматология «Три поколения»", poly: MID_TR, pin: [490, 200] },
    { id: "kidsdent", label: "Детская стоматология", poly: LW, pin: [340, 590] }
  ],
  "2": [
    { id: "eye", label: "Офтальмология", poly: TL },
    { id: "office2", label: "Офисы", poly: [[400, 66], [480, 66], [480, 180], [400, 180]] },
    { id: "lifemed", label: "LifeMed", poly: [[480, 66], [700, 66], [718, 84], [718, 180], [480, 180]] },
    { id: "cosmo", label: "Косметология", poly: [[400, 180], [718, 180], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [428, 452], [360, 430], [330, 300], [400, 282]], pin: [530, 250] },
    { id: "psy", label: "Психотерапия", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [360, 430], [428, 452], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [340, 570] }
  ],
  "1": [
    { id: "invitro", label: "Инвитро", poly: [[75, 66], [180, 66], [180, 235], [108, 235], [66, 100]] },
    { id: "optics", label: "Оптика", poly: [[180, 66], [290, 66], [290, 200], [180, 200]] },
    { id: "pharmacy", label: "Аптека", poly: [[400, 66], [555, 66], [555, 282], [400, 282]] },
    { id: "cafe", label: "Кафе", poly: [[555, 66], [700, 66], [718, 84], [718, 262], [700, 282], [640, 288], [585, 300], [555, 312]] },
    { id: "hall", label: "Холл", poly: [[400, 282], [555, 282], [555, 312], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [320, 500], [300, 410], [330, 300]], pin: [390, 400] },
    { id: "mrt", label: "МРТ-Эксперт", poly: LW, pin: [340, 590] }
  ],
  "-1": [
    { id: "service", label: "Служебная зона", poly: [[75, 66], [700, 66], [718, 84], [718, 262], [700, 282], [555, 282], [400, 282], [330, 300], [127, 300], [66, 100]], pin: [560, 160] },
    { id: "parking", label: "Паркинг", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [330, 300], [400, 282], [555, 282], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [360, 520] }
  ]
};

/* ---------- проекция одного этажа ---------- */
const W = 700;
const C = [392, 386];
const ANG = -0.42;
const TILT = 0.5;
const S = W / 720;
const TH = 12;

function proj([x, y], dz = 0) {
  const dx = x - C[0];
  const dy = y - C[1];
  const c = Math.cos(ANG);
  const s = Math.sin(ANG);
  return [W / 2 + (dx * c - dy * s) * S, 300 + (dx * s + dy * c) * S * TILT - dz];
}

const pts = (poly, dz) => poly.map((p) => proj(p, dz).map((v) => v.toFixed(1)).join(",")).join(" ");
const quad = (a, b, c, d) => [a, b, c, d].map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ");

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

/* вертикальные грани многоугольника: дальние рисуются первыми */
function walls(poly, z0, z1, attrs, parent) {
  const faces = poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = proj(p, z1);
    const b = proj(q, z1);
    return { pts: quad(a, b, proj(q, z0), proj(p, z0)), depth: (a[1] + b[1]) / 2 };
  });
  faces.sort((m, n) => m.depth - n.depth).forEach((f) => el("polygon", { points: f.pts, ...attrs }, parent));
}

/* метка: кружок на ножке, подпись справа */
function pin(parent, at, z, { label, icon, big, id, labelOffsetY = 0 }) {
  const base = proj(at, z);
  const r = big ? 15 : icon ? 12 : 9;
  const h = big ? 38 : icon ? 30 : 24;
  const cy = base[1] - h;
  const g = el("g", { class: "cem-pin" + (big ? " cem-pin--ours" : "") + (icon ? " cem-pin--core" : ""), ...(id ? { "data-place": id } : {}) }, parent);
  el("ellipse", { class: "cem-pin__shadow", cx: base[0], cy: base[1], rx: 5, ry: 2.4 }, g);
  el("line", { class: "cem-pin__stem", x1: base[0], y1: base[1], x2: base[0], y2: cy + r }, g);
  el("circle", { class: "cem-pin__circle", cx: base[0], cy, r }, g);
  if (big) {
    el("path", { class: "cem-pin__mark", d: `M${base[0] - 6} ${cy}h12M${base[0]} ${cy - 6}v12` }, g);
  } else if (icon === "lift") {
    el("path", { class: "cem-pin__mark", d: `M${base[0] - 4} ${cy - 1.5}l4-4 4 4M${base[0] - 4} ${cy + 1.5}l4 4 4-4` }, g);
  } else if (icon === "wc") {
    el("text", { class: "cem-pin__wc", x: base[0], y: cy + 3.2, "text-anchor": "middle" }, g).textContent = "WC";
  } else {
    el("circle", { class: "cem-pin__dot", cx: base[0], cy, r: 3.2 }, g);
  }
  if (label) {
    const textX = base[0] + r + 20;
    el("rect", { class: "cem-pin__label-bg", "data-for-label": id || "", x: textX - 10, y: cy + labelOffsetY - 18, width: 0, height: 36, rx: 18 }, g);
    el("text", { class: "cem-pin__label", x: textX, y: cy + labelOffsetY, "dominant-baseline": "central" }, g).textContent = label;
  }
  return g;
}

function drawFloor(svg, id, places) {
  const ours = id === "4";
  const g = el("g", { class: "cem-floor" + (ours ? " cem-floor--ours" : ""), "data-floor": id }, svg);
  const slab = el("g", { class: "cem-layer", "data-depth": 0 }, g);
  const mid = el("g", { class: "cem-layer", "data-depth": 0.5 }, g);
  const top = el("g", { class: "cem-layer", "data-depth": 1 }, g);
  const rooms = new Map();
  const pins = new Map();

  // мягкая тень и плита с толщиной
  const sh = proj([392, 430]);
  el("ellipse", { class: "cem-floor__shadow", cx: sh[0], cy: sh[1] + 30, rx: W * 0.36, ry: W * 0.11 }, slab);
  walls(BUILDING, 0, TH, { class: "cem-floor__side" }, slab);
  const floorTop = el("polygon", { class: "cem-floor__top", points: pts(BUILDING, TH) }, slab);
  if (ours) rooms.set("ours", floorTop);

  // фактура — редкие точки по плите
  let seed = 7 + Number(id.replace("-", "9"));
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let k = 0; k < 90; k++) {
    const p = [70 + rnd() * 650, 66 + rnd() * 640];
    if (inside(p, BUILDING) && !CORES.some((c) => inside(p, c.poly))) {
      const d = proj(p, TH);
      el("circle", { class: "cem-floor__dot", cx: d[0].toFixed(1), cy: d[1].toFixed(1), r: 1.4 }, slab);
    }
  }

  // помещения — тонкие перегородки, подсветка по наведению
  if (!ours) {
    places.forEach((p) => {
      rooms.set(p.id, el("polygon", { class: "cem-room", points: pts(p.poly, TH), "data-place": p.id }, slab));
    });
  }

  // Контуры подсветки рисуются отдельным верхним слоем, поверх линий соседних помещений.
  const highlights = new Map();
  el("polygon", { class: "cem-floor__edge", points: pts(BUILDING, TH) }, slab);
  const highlightLayer = el("g", { class: "cem-room-highlights", "aria-hidden": "true" }, slab);
  places.forEach((p) => {
    highlights.set(p.id, el("polygon", { class: "cem-room-highlight", points: pts(p.poly, TH), fill: "transparent", stroke: "transparent", "stroke-width": 2.5, "stroke-linejoin": "round" }, highlightLayer));
  });

  // ядро: лифты и санузлы — белые объёмы
  CORES.forEach((c) => {
    walls(c.poly, TH, TH + 26, { class: "cem-core__side" }, mid);
    el("polygon", { class: "cem-core__top", points: pts(c.poly, TH + 26) }, mid);
  });
  CORES.forEach((c) => pin(top, c.pin, TH + 26, { icon: c.icon }));

  // метки помещений
  places.forEach((p) => {
    const labelOffsetY = p.id === "para" ? -24 : p.id === "invitro" ? 12 : 0;
    pins.set(p.id, pin(top, p.pin || centroid(p.poly), TH, { label: p.label, big: p.ours, id: p.id, labelOffsetY }));
  });

  return { g, rooms, highlights, pins, layers: [slab, mid, top] };
}

export function initCemMap() {
  const root = $("[data-cem-map]");
  const svg = $("[data-cem-svg]", root || document);
  if (!root || !svg) return;

  const title = $("[data-cem-floor-title]", root);
  const sub = $("[data-cem-floor-sub]", root);
  const rows = $$("[data-cem-floor]", root);

  svg.textContent = "";
  const floors = new Map(Object.entries(FLOORS).map(([id, places]) => [id, drawFloor(svg, id, places)]));

  // Подложка следует за измеренной подписью, а viewBox охватывает все этажи.
  function measureLabelsAndViewBox() {
    const labels = svg.querySelectorAll(".cem-pin__label");
    labels.forEach((text) => {
      const box = text.getBBox();
      const bg = text.previousElementSibling;
      const x = box.x - 10;
      const y = box.y - 4;
      const width = box.width + 20;
      const height = box.height + 8;
      bg.setAttribute("x", x);
      bg.setAttribute("y", y);
      bg.setAttribute("width", width);
      bg.setAttribute("height", height);
      bg.setAttribute("rx", height / 2);
    });

    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    svg.querySelectorAll(".cem-floor__top, .cem-core__top, .cem-pin__circle, .cem-pin__label-bg, .cem-floor__side").forEach((n) => {
      const b = n.getBBox();
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.width);
      y1 = Math.max(y1, b.y + b.height);
    });
    svg.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(1)).join(" "));
  }
  measureLabelsAndViewBox();
  document.fonts?.ready.then(measureLabelsAndViewBox);
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");

  let current = null;

  function show(id) {
    current = floors.get(id) || floors.get("4");
    floors.forEach((f, key) => f.g.classList.toggle("is-current", key === id));
    const row = rows.find((r) => r.dataset.cemFloor === id);
    if (title) {
      title.textContent = $(".cem-acc__title", row)?.textContent || "";
      title.style.setProperty("--fl", row ? getComputedStyle(row).getPropertyValue("--fl") : "");
    }
    if (sub) sub.textContent = row?.dataset.cemSub || "";
  }

  function open(row) {
    rows.forEach((r) => {
      const isIt = r === row;
      r.classList.toggle("is-open", isIt);
      $(".cem-acc__head", r).setAttribute("aria-expanded", String(isIt));
    });
    show(row.dataset.cemFloor);
  }

  $$(".cem-acc__item[data-cem-place]", root).forEach((item) => {
    const highlight = (active) => {
      const floorId = item.closest("[data-cem-floor]")?.dataset.cemFloor;
      const floor = floors.get(floorId);
      const outline = floor?.highlights.get(item.dataset.cemPlace);
      const pin = floor?.pins.get(item.dataset.cemPlace);
      if (outline) {
        outline.classList.toggle("is-highlighted", active);
        outline.setAttribute("fill", active ? "color-mix(in srgb, var(--fl) 34%, #fff)" : "transparent");
        outline.setAttribute("stroke", active ? "var(--fl)" : "transparent");
      }
      pin?.classList.toggle("is-highlighted", active);
      item.classList.toggle("is-highlighted", active);
    };
    item.addEventListener("mouseenter", () => highlight(true));
    item.addEventListener("mouseleave", () => highlight(false));
  });

  rows.forEach((row) => {
    // повторный клик по открытому этажу сворачивает его (схема остаётся на этом этаже)
    $(".cem-acc__head", row).addEventListener("click", () => {
      if (row.classList.contains("is-open")) {
        row.classList.remove("is-open");
        $(".cem-acc__head", row).setAttribute("aria-expanded", "false");
      } else {
        open(row);
      }
    });
  });

  open(rows.find((r) => r.classList.contains("is-open")) || rows.find((r) => r.dataset.cemFloor === "4"));

  /* ---------- параллакс: плита, ядро и метки сдвигаются с разной глубиной ---------- */
  if (reducedMotion.matches || !window.matchMedia("(hover: hover)").matches) return;

  const stage = svg.parentElement;
  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  let raf = 0;

  function tick() {
    cur.x += (target.x - cur.x) * 0.08;
    cur.y += (target.y - cur.y) * 0.08;
    current.layers.forEach((layer) => {
      const d = Number(layer.dataset.depth);
      layer.setAttribute("transform", `translate(${(cur.x * (4 + d * 14)).toFixed(2)} ${(cur.y * (2 + d * 9)).toFixed(2)})`);
    });
    raf = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.001 ? requestAnimationFrame(tick) : 0;
  }

  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    kick();
  });

  stage.addEventListener("pointerleave", () => {
    target.x = 0;
    target.y = 0;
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
