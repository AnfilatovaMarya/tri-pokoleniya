/*
  «Три поколения» в составе ЦЭМ — поэтажная схема (лёгкая плоская версия).

  В <svg data-cem-svg> рисуется плоская схема выбранного этажа:
  цветные помещения с белыми иконками и подписями единого кегля внутри,
  светло-серые общие зоны. Справа — кнопки этажей [data-cem-floor-btn],
  по умолчанию открыт 1 этаж.

  Координаты помещений — в системе плана здания (ось y вниз). Поле short — короткая
  подпись на схеме (можно с \n для переноса), полное название остаётся в <title>
  и показывается в интерактивной подсказке при наведении / тапе.
*/

import { $, $$ } from "../utils/dom.js";

const NS = "http://www.w3.org/2000/svg";

/* ---------- геометрия здания ---------- */
const ARC = [[718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500]];
const BUILDING = [[75, 66], [700, 66], [718, 84], ...ARC, [458, 640], [450, 665], [262, 705], [245, 698], [66, 100]];
const TL = [[75, 66], [290, 66], [290, 300], [127, 300], [66, 100]];
const LW = [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]];
const MID_TR = [[400, 66], [700, 66], [718, 84], ...ARC, [320, 500], [300, 410], [330, 300], [400, 282]];

/* ---------- этажи и помещения ---------- */
const FLOOR_META = {
  "5": "Реабилитация, ВРТ, детская зона",
  "4": "«Три поколения»",
  "3": "Стоматология",
  "2": "Офтальмология, косметология",
  "1": "Анализы, МРТ, аптека, кафе",
  "-1": "Паркинг"
};

/* Оттенки из цветовой палитры ИИ-помощника: бирюзовый циан, небесный и синий ореолы, персик и лиловый */
const FLOOR_COLORS = {
  "5": "#924cf6",
  "4": "#0aabe6",
  "3": "#1abc71",
  "2": "#fb7341",
  "1": "#0fc3cc",
  "-1": "#586674"
};

/* Поясняющие подписи в карточке ховера (под полным названием помещения) */
const ROOM_NOTES = {
  rehab: "Физиотерапия, восстановление и ЛФК",
  play: "Пространство для игр и занятий детей",
  onlog: "Офис компании «Онлог»",
  vrt: "Лечение бесплодия и репродуктивное здоровье",
  tricho: "Диагностика и лечение волос и кожи головы",
  para: "Сопровождение пациентов и мягкая терапия",
  mrtoffice: "Консультация и запись на МРТ",
  ours: "Весь этаж семейной клиники «Три поколения»",
  office3: "Административные службы и офисные помещения",
  dent: "Взрослая стоматология полного цикла",
  kidsdent: "Бережное лечение зубов для детей",
  eye: "Проверка зрения и офтальмологическая помощь",
  office2: "Офисные помещения бизнес-центра",
  lifemed: "Превентивная медицина и чек-апы",
  cosmo: "Эстетическая и аппаратная косметология",
  psy: "Психологическая и психотерапевтическая помощь",
  invitro: "Забор крови и лабораторные анализы",
  optics: "Подбор очков и контактных линз",
  pharmacy: "Лекарства, витамины и уходовая косметика",
  cafe: "Кофе и лёгкие перекусы для посетителей",
  hall: "Ресепшен, навигация и хранение вещей",
  mrt: "МРТ-диагностика и рентгенологические исследования",
  service: "Технические и вспомогательные помещения",
  parking: "Подземная парковка для пациентов и гостей"
};
const FLOOR_LEVEL = { "5": 5, "4": 4, "3": 3, "2": 2, "1": 1, "-1": -1 };

/* Единый размер шрифта подписей и иконок на всех этажах (в единицах SVG) */
const LABEL_FS = 21;
const LABEL_ICON = 23;

const FLOORS = {
  "5": [
    { id: "rehab", label: "Клиника реабилитации", short: "РЕАБИЛИТАЦИЯ", icon: "rehab", poly: TL },
    { id: "play", label: "Детская игровая зона", short: "ДЕТСКАЯ", icon: "play", poly: [[400, 66], [560, 66], [560, 170], [400, 170]], pin: [482, 116] },
    { id: "onlog", label: "Офис компании «Онлог»", short: "ОНЛОГ", icon: "office", poly: [[560, 66], [700, 66], [718, 84], [718, 170], [560, 170]] },
    { id: "vrt", label: "Клиника ВРТ", short: "КЛИНИКА ВРТ", icon: "vrt", poly: [[400, 170], [718, 170], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [400, 420], [330, 300], [400, 282]], pin: [545, 245] },
    { id: "tricho", label: "Клиника трихологии", short: "ТРИХОЛОГИЯ", icon: "tricho", poly: [[300, 410], [400, 420], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [340, 686], [300, 500]], pin: [388, 570] },
    { id: "para", label: "Кабинеты парамедицины", short: "ПАРАМЕД.", icon: "para", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [300, 500], [318, 600], [214, 600]], pin: [263, 450] },
    { id: "mrtoffice", label: "Офис «МРТ-Эксперт»", short: "ОФИС", icon: "mrt", poly: [[214, 600], [318, 600], [340, 686], [262, 705], [245, 698]], pin: [272, 642] }
  ],
  "4": [
    { id: "ours", label: "Многопрофильная семейная клиника «Три поколения» — весь этаж", short: "ТРИ ПОКОЛЕНИЯ", icon: "ours", textPos: [625, 525], poly: BUILDING, pill: true }
  ],
  "3": [
    { id: "office3", label: "Управляющая компания и офисы", short: "ОФИСЫ", icon: "office", poly: TL },
    { id: "dent", label: "Стоматология «Три поколения»", short: "СТОМАТОЛОГИЯ\n«ТРИ ПОКОЛЕНИЯ»", icon: "dent", poly: MID_TR, pin: [505, 225] },
    { id: "kidsdent", label: "Клиника детской стоматологии", short: "ДЕТСКАЯ\nСТОМАТОЛОГИЯ", icon: "kidsdent", poly: LW, pin: [335, 575] }
  ],
  "2": [
    { id: "eye", label: "Клиника офтальмологии «Зрение»", short: "ОФТАЛЬМОЛОГИЯ", icon: "eye", poly: TL },
    { id: "office2", label: "Офисы", short: "ОФИСЫ", icon: "office", poly: [[400, 66], [480, 66], [480, 180], [400, 180]], pin: [440, 124] },
    { id: "lifemed", label: "LifeMed — превентивная медицина", short: "LIFEMED", icon: "life", poly: [[480, 66], [700, 66], [718, 84], [718, 180], [480, 180]] },
    { id: "cosmo", label: "Клиника косметологии", short: "КОСМЕТОЛОГИЯ", icon: "cosmo", poly: [[400, 180], [718, 180], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [428, 452], [360, 430], [330, 300], [400, 282]], pin: [540, 250] },
    { id: "psy", label: "Клиника психотерапии «Династия»", short: "ПСИХОТЕРАПИЯ", icon: "psy", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [360, 430], [428, 452], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [335, 565] }
  ],
  "1": [
    { id: "invitro", label: "Пункт забора анализов «Инвитро»", short: "ИНВИТРО", icon: "invitro", textPos: [162.8, 245.55], poly: [[75, 66], [180, 66], [180, 235], [108, 235], [66, 100]] },
    { id: "optics", label: "Салон оптики «Зрение»", short: "ОПТИКА", icon: "optics", textPos: [312.55, 205.55], poly: [[180, 66], [290, 66], [290, 200], [180, 200]] },
    { id: "pharmacy", label: "Аптека «Фармсервис»", short: "АПТЕКА", icon: "pharmacy", textPos: [678.8, 165.7], poly: [[400, 66], [555, 66], [555, 282], [400, 282]] },
    { id: "cafe", label: "Кафе для посетителей", short: "КАФЕ", icon: "cafe", textPos: [908.8, 120.7], poly: [[555, 66], [700, 66], [718, 84], [718, 262], [700, 282], [640, 288], [585, 300], [555, 312]] },
    { id: "hall", label: "Холл, ресепшен и гардероб", short: "ГАРДЕРОБ", icon: "hall", muted: true, corridor: true, textPos: [667.45, 363.5], poly: [[400, 282], [555, 282]] },
    { id: "mrt", label: "Центр рентгенологии «МРТ-Эксперт»", short: "МРТ-\nЭКСПРЕСС", icon: "mrt", textPos: [666.35, 549.7], poly: LW }
  ],
  "-1": [
    { id: "service", label: "Служебные помещения", short: "СЛУЖЕБНАЯ\nЗОНА", icon: "service", muted: true, poly: [[75, 66], [700, 66], [718, 84], [718, 262], [700, 282], [555, 282], [400, 282], [330, 300], [127, 300], [66, 100]], pin: [555, 165] },
    { id: "parking", label: "Подземный паркинг", short: "ПАРКИНГ", icon: "parking", poly: [[136, 330],[240, 330], [240, 410], [300, 410], [330, 300], [400, 282], [555, 282], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [350, 520] }
  ]
};

/* ---------- единый набор линейных иконок 24×24 ---------- */
const ICONS = {
  rehab: ["M3 12h4l2.5-6 4.5 12 2.5-6H21"],
  play: ["M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.7l-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z"],
  office: ["M5 21V4h10v17M15 9h4v12M3 21h18M8 8h2M8 12h2M8 16h2"],
  vrt: ["M12 20S4.5 15.2 4.5 9.6A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7.5 2.6C19.5 15.2 12 20 12 20z", "M8.5 11.5h2l1-2 1.5 4 1-2h1.5"],
  tricho: ["M6 20c0-8 3-15 12-16M10 20c0-7 3-12 10-13M3 20c0-6 1.5-10 6-13"],
  para: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0", "M12 8v8M8 12h8"],
  mrt: ["M4 4h16v16H4z", "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0", "M2 12h2M20 12h2"],
  ours: ["M3 11l9-7 9 7M5 10v10h14V10M12 12.5v5M9.5 15h5"],
  dent: ["M7 3.5c-2.3 0-3.8 1.9-3.8 4.3 0 3.8 1.9 5.8 2.8 11.5.4 2 2.8 2 3.3 0l1.4-4.8h2.6l1.4 4.8c.5 2 2.9 2 3.3 0 .9-5.7 2.8-7.7 2.8-11.5 0-2.4-1.5-4.3-3.8-4.3-1.9 0-3 1.4-5 1.4s-3.1-1.4-5-1.4z"],
  kidsdent: ["M6.5 5c-1.9 0-3 1.6-3 3.5 0 3.2 1.6 4.8 2.3 9.6.3 1.6 2.3 1.6 2.7 0l1.1-4h1.8l1.1 4c.4 1.6 2.4 1.6 2.7 0 .7-4.8 2.3-6.4 2.3-9.6 0-1.9-1.1-3.5-3-3.5-1.5 0-2.4 1.2-4 1.2S8 5 6.5 5z", "M19 2v4M17 4h4"],
  eye: ["M2 12s3.5-6.5 10-6.5 10 6.5 10 6.5-3.5 6.5-10 6.5S2 12 2 12z", "M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0"],
  life: ["M5 19C5 9.5 11 4.5 20 4.5c0 9.5-5 14.5-15 14.5zM5 19c3-5 6-8 10.5-10.5"],
  cosmo: ["M12 3.5l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2zM19 3v4M17 5h4"],
  psy: ["M4 4.5h16v11H9.5L4 19.5zM8 9h8M8 12h5"],
  invitro: ["M3 12h4l2.5-6 4.5 12 2.5-6H21"],
  optics: ["M10.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M20.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M10.5 12c1-.8 2-.8 3 0M3.5 11L2.2 7.5M20.5 11l1.3-3.5"],
  pharmacy: ["M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"],
  cafe: ["M4 9h12v5.5A4.5 4.5 0 0 1 11.5 19h-3A4.5 4.5 0 0 1 4 14.5zM16 10h1.5a2.2 2.2 0 0 1 0 4.4H16M3 21h14M7.5 6.5V4.5M11.5 6.5V4.5"],
  hall: ["M12 7a1.8 1.8 0 1 1 1.8-1.8M12 7v2.2l9 6.3H3zM4 19h16"],
  service: ["M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10"],
  parking: ["M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 17V7h3.8a3 3 0 0 1 0 6H8.5"],
  lift: ["M8 20V4M4.5 7.5L8 4l3.5 3.5M16 4v16M12.5 16.5L16 20l3.5-3.5"],
  wc: [
    "M8.6 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0",
    "M3.2 12.2l1-4h5.6l1 4M5.2 8.2v5h3.6v-5M5.9 13.2V20M8.1 13.2V20",
    "M18.6 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0",
    "M15.2 7.5h3.6l1.8 6.5h-7.2zM16 14v6M18 14v6"
  ]
};

/* ---------- проекция ---------- */
const W = 700;
const C = [392, 386];
const ANG = -0.42;
const TILT = 0.5;
const S = W / 720;

/* Матрица перехода из старой проекции в систему координат векторного макета (1097×682) */
const MAP_MX = [1.5885573107, -0.2231790874, 180.09194405];
const MAP_MY = [0.0635310806, 1.7845150606, -193.45545971];

function proj([x, y]) {
  const dx = x - C[0];
  const dy = y - C[1];
  const c = Math.cos(ANG);
  const s = Math.sin(ANG);
  const px = W / 2 + (dx * c - dy * s) * S;
  const py = 300 + (dx * s + dy * c) * S * TILT;
  return [
    MAP_MX[0] * px + MAP_MX[1] * py + MAP_MX[2],
    MAP_MY[0] * px + MAP_MY[1] * py + MAP_MY[2]
  ];
}

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const key in attrs) if (attrs[key] !== undefined) node.setAttribute(key, attrs[key]);
  parent.appendChild(node);
  return node;
}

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

/* контур многоугольника со скруглёнными углами */
function roundedPath(points, radius) {
  const n = points.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const cur = points[i];
    const next = points[(i + 1) % n];
    const v1 = [prev[0] - cur[0], prev[1] - cur[1]];
    const v2 = [next[0] - cur[0], next[1] - cur[1]];
    const l1 = Math.hypot(v1[0], v1[1]) || 1;
    const l2 = Math.hypot(v2[0], v2[1]) || 1;
    const r1 = Math.min(radius, l1 * 0.35);
    const r2 = Math.min(radius, l2 * 0.35);
    const a = [cur[0] + (v1[0] / l1) * r1, cur[1] + (v1[1] / l1) * r1];
    const b = [cur[0] + (v2[0] / l2) * r2, cur[1] + (v2[1] / l2) * r2];
    if (i === 0) d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
    else d += `L${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
    d += `Q${cur[0].toFixed(1)} ${cur[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

function drawIcon(parent, name, cx, cy, size, color) {
  if (name === "wc") {
    // сплошная геометрическая пиктограмма: голова-круг + треугольник (как в референсе)
    const g = el("g", {
      class: "cem-room-icon",
      transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${(size / 24).toFixed(3)}) translate(-12 -12)`,
      fill: color
    }, parent);
    el("circle", { cx: 6.5, cy: 4.9, r: 2.65 }, g);
    el("path", { d: roundedPath([[6.5, 9.7], [10.9, 20.4], [2.1, 20.4]], 0.85) }, g);
    el("circle", { cx: 17.5, cy: 4.9, r: 2.65 }, g);
    el("path", { d: roundedPath([[13.1, 10.4], [21.9, 10.4], [17.5, 20.4]], 0.85) }, g);
    return g;
  }
  const g = el("g", {
    class: "cem-room-icon",
    transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${(size / 24).toFixed(3)}) translate(-12 -12)`,
    fill: "none",
    stroke: color,
    "stroke-width": 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  }, parent);
  (ICONS[name] || ICONS.ours).forEach((d) => el("path", { d }, g));
  return g;
}

/* Векторные фигуры комнат 1 этажа и блоков ядра из макета PDF (система координат 1097×682) */
const PDF_ROOMS = {
  invitro:   "M41.3 218.5C39.34 206.57 47.19 195.23 59.08 192.81L190.86 166.0L270.99 288.64C275.74 295.73 271.65 305.47 263.13 307.21L175.86 325.0L50.21 232.99C45.45 229.51 42.25 224.31 41.3 218.5Z",
  optics:   "M191.0 165.77L350.91 133.0L422.0 242.23L262.09 275.0L191.0 165.77Z",
  pharmacy:   "M511.0 100.33L736.37 54.0L851.0 230.67L625.63 277.0L511.0 100.33Z",
  cafe:   "M736.0 54.46L933.6 14.21C942.51 12.39 951.73 12.63 960.53 14.9C974.97 18.63 987.48 27.61 995.61 40.07L1067.68 150.51C1073.68 159.72 1073.41 171.66 1066.99 180.58C1063.77 185.05 1059.25 188.41 1054.04 190.22L866.73 255.0L736.0 54.46Z",
  mrt:   "M267.0 393.98L417.63 363.0L460.76 429.51L547.87 411.59L617.99 472.5C622.2 476.21 627.89 477.72 633.37 476.59L758.21 450.92L892.24 546.6C896.71 549.8 899.54 554.83 899.95 560.32C900.57 568.67 895.53 576.41 887.65 579.19L658.86 659.81C652.4 662.08 645.59 663.16 638.75 662.98C626.98 662.68 615.61 658.68 606.22 651.56L267.0 393.98Z"
};
const PDF_CORES = [
  "M351.0 133.74L510.6 101.0L625.0 276.93L533.06 313.16L475.36 325.0L351.0 133.74Z",
  "M418.08 363.39C410.79 352.11 417.07 336.98 430.16 334.31L533.33 313.0L548.0 412.06L461.11 430.0L418.08 363.39Z"
];

function drawRoomLabel(parent, room, persp = false) {
  const lines = room.short.split("\n");
  const fs = LABEL_FS;
  const iconSize = LABEL_ICON;
  const showIcon = !room.noIcon && Boolean(room.icon);
  const gap = 6;
  const lh = persp ? fs * 1.04 : fs * 1.1;
  const color = room.muted ? (room.corridor ? "#949494" : "#6c7682") : "#ffffff";
  const [cx, cy] = room.textPos || room.anchorScreen;
  const box = el("g", { class: "cem-label-box" }, parent);

  const blockH = (showIcon ? iconSize + gap : 0) + lines.length * lh;
  room.blockH = blockH;
  const top = cy - blockH / 2;
  if (showIcon) drawIcon(box, room.icon, cx, top + iconSize / 2, iconSize, color);
  // Тест на 1 этаже: строки лежат в плоскости плана (угол ~-22° вдоль кромки и уход в глубину),
  // многострочные подписи выравнены по левому краю, матрица центрирована в точке подписи.
  let textParent = box;
  if (persp) {
    const a = 0.93, b = -0.37, c = 0.14, d = 0.86;
    const tx = (cx - (a * cx + c * cy)).toFixed(2);
    const ty = (cy - (b * cx + d * cy)).toFixed(2);
    textParent = el("g", { class: "cem-label-persp", transform: `matrix(${a} ${b} ${c} ${d} ${tx} ${ty})` }, box);
  }
  const textEls = lines.map((line, i) => {
    const textCy = top + (showIcon ? iconSize + gap : 0) + lh * i + lh / 2;
    return el("text", {
      class: "cem-room-label" + (room.muted ? " cem-room-label--muted" : ""),
      x: cx.toFixed(1),
      y: textCy.toFixed(1),
      "text-anchor": persp && lines.length > 1 ? "start" : "middle",
      "dominant-baseline": "central",
      fill: color
    }, textParent);
  });
  textEls.forEach((t, i) => { t.textContent = lines[i]; });
  if (persp && textEls.length > 1) {
    const maxW = Math.max(...textEls.map((t) => t.getComputedTextLength() || 0));
    if (maxW > 0) textEls.forEach((t) => t.setAttribute("x", (cx - maxW / 2).toFixed(1)));
  }
  return box;
}

/* ---------- геометрическая проверка отступов подписей ---------- */
function samplePathPoints(pathEl, count = 96) {
  const len = pathEl.getTotalLength();
  const out = [];
  for (let i = 0; i < count; i++) {
    const p = pathEl.getPointAtLength((len * i) / count);
    out.push([p.x, p.y]);
  }
  return out;
}

/* ---------- объём комнаты при ховере ---------- */
const EXTRUDE_H = 15;

function signedArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  }
  return a;
}

// Основание в исходном контуре + соединяющие четырёхугольники от каждого ребра к сдвинутому вверх краю.
function buildSideD(pts, baseArea, h) {
  let d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
  if (h < 0.05) return d;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    let quad = [a, b, [b[0], b[1] - h], [a[0], a[1] - h]];
    if ((signedArea(quad) > 0) !== (baseArea > 0)) quad = quad.reverse();
    d += "M" + quad.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
  }
  return d;
}

function raisedTopD(pts, h) {
  return "M" + pts.map((p) => `${p[0].toFixed(1)} ${(p[1] - h).toFixed(1)}`).join("L") + "Z";
}

/* Плашка с логотипом «Три поколения» на 4 этаже: белая пилюля с тенью,
   светлая линия-указатель от левой части плашки и якорь-точка с синим ореолом на схеме */
const PILL_LOGO = "assets/images/common/logo.svg";
function drawClinicPill(parent, floorColor) {
  const [ax, ay] = proj([408, 408]);
  const logoH = 56, logoW = logoH * (203 / 38);
  const w = logoW + 64, h = 100, gap = 88;
  const x = ax - 12, y = ay - gap - h;
  const pill = el("g", { class: "cem-pill", "pointer-events": "none" }, parent);
  const defs = el("defs", {}, pill);
  const filter = el("filter", { id: "cem-pill-shadow", x: "-40%", y: "-60%", width: "180%", height: "240%" }, defs);
  el("feDropShadow", { dx: 0, dy: 8, stdDeviation: 10, "flood-color": "#14323c", "flood-opacity": ".16" }, filter);
  // вертикальная линия от левого края плашки к якорю
  el("line", {
    x1: ax.toFixed(1), y1: (y + h + 16).toFixed(1),
    x2: ax.toFixed(1), y2: (ay - 6).toFixed(1),
    stroke: "#eaf6fc", "stroke-width": 2
  }, pill);
  // якорь: плоский светлый ореол в плоскости этажа + белая точка
  el("ellipse", { cx: ax.toFixed(1), cy: ay.toFixed(1), rx: 26, ry: 10, fill: "#bfe6f7", opacity: ".85" }, pill);
  el("circle", { cx: ax.toFixed(1), cy: ay.toFixed(1), r: 5, fill: "#ffffff" }, pill);
  el("rect", {
    x: x.toFixed(1), y: y.toFixed(1), width: w, height: h, rx: 20,
    fill: "#ffffff", filter: "url(#cem-pill-shadow)"
  }, pill);
  el("image", {
    href: PILL_LOGO, x: (x + 32).toFixed(1), y: (y + (h - logoH) / 2).toFixed(1),
    width: logoW.toFixed(1), height: logoH
  }, pill);
  return pill;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function minDistToEdges(px, py, poly) {
  let min = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    min = Math.min(min, distToSegment(px, py, poly[j][0], poly[j][1], poly[i][0], poly[i][1]));
  }
  return min;
}

function boxSamples(cx, cy, hw, hh) {
  const pts = [];
  const nx = Math.max(4, Math.ceil((hw * 2) / 7));
  const ny = Math.max(3, Math.ceil((hh * 2) / 7));
  for (let i = 0; i <= nx; i++) {
    const x = cx - hw + (2 * hw * i) / nx;
    pts.push([x, cy - hh], [x, cy + hh]);
  }
  for (let i = 0; i <= ny; i++) {
    const y = cy - hh + (2 * hh * i) / ny;
    pts.push([cx - hw, y], [cx + hw, y]);
  }
  return pts;
}

/* Ищет центр подписи с максимальным запасом до краёв комнаты, внешнего контура и блоков ядра */
function findLabelSpot(poly, slabPoly, coresPoly, w, blockH, pref) {
  const hw = w / 2 + 2;
  const hh = blockH / 2 + 1;
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const samplesCache = new Map();
  const grid = [[pref[0], pref[1]]];
  for (let x = x0; x <= x1; x += 7) for (let y = y0; y <= y1; y += 7) grid.push([x, y]);

  // 1) строгие пороги отступа: берём лучший баланс запаса и близости к исходному центру
  for (const margin of [12, 9, 6]) {
    let best = null;
    for (const [cx, cy] of grid) {
      const samples = boxSamples(cx, cy, hw, hh);
      let minClear = Infinity;
      let ok = true;
      for (const [px, py] of samples) {
        if (!pointInPoly(px, py, poly)) { ok = false; break; }
        const dRoom = minDistToEdges(px, py, poly);
        if (dRoom < margin) { ok = false; break; }
        minClear = Math.min(minClear, dRoom);
        if (!pointInPoly(px, py, slabPoly) || minDistToEdges(px, py, slabPoly) < 16) { ok = false; break; }
        for (const core of coresPoly) {
          if (pointInPoly(px, py, core) || minDistToEdges(px, py, core) < 10) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (!ok) continue;
      const score = minClear * 2 - Math.hypot(cx - pref[0], cy - pref[1]) * 0.18;
      if (!best || score > best.score) best = { x: cx, y: cy, score };
    }
    if (best) {
      const coarse = { ...best };
      for (let dx = -8; dx <= 8; dx += 2) for (let dy = -8; dy <= 8; dy += 2) {
        const cx = coarse.x + dx, cy = coarse.y + dy;
        let minClear = Infinity, ok = true;
        for (const [px, py] of boxSamples(cx, cy, hw, hh)) {
          if (!pointInPoly(px, py, poly) || minDistToEdges(px, py, poly) < margin) { ok = false; break; }
          minClear = Math.min(minClear, minDistToEdges(px, py, poly));
          if (minDistToEdges(px, py, slabPoly) < 16 || coresPoly.some((c) => pointInPoly(px, py, c) || minDistToEdges(px, py, c) < 10)) { ok = false; break; }
        }
        if (!ok) continue;
        const score = minClear * 2 - Math.hypot(cx - pref[0], cy - pref[1]) * 0.18;
        if (score > best.score) best = { x: cx, y: cy, score };
      }
      return [best.x, best.y];
    }
  }

  // 2) запасной вариант: чистый максимин по подписанному расстоянию до границ
  let bestMin = -Infinity, bestPos = null;
  for (const [cx, cy] of grid) {
    let mc = Infinity;
    for (const [px, py] of boxSamples(cx, cy, hw, hh)) {
      const c = pointInPoly(px, py, poly)
        ? Math.min(minDistToEdges(px, py, poly), minDistToEdges(px, py, slabPoly) - 10)
        : -minDistToEdges(px, py, poly);
      if (c < mc) mc = c;
      if (coresPoly.some((core) => pointInPoly(px, py, core))) { mc = -1000; break; }
    }
    if (mc > bestMin) { bestMin = mc; bestPos = [cx, cy]; }
  }
  void samplesCache;
  return bestPos || pref;
}

function drawFloor(svg, id, places) {
  const color = FLOOR_COLORS[id] || "#34c5cf";
  const g = el("g", {
    class: "cem-floor",
    "data-floor": id,
    style: `--floor-color: ${color}`
  }, svg);

  const slabD = roundedPath(BUILDING.map(proj), 18);

  // «Листы» стопки: во время переключения этажа появляются под схемой и собираются в неё
  const plates = [0.7, 1].map(() => el("path", {
    class: "cem-stack-plate",
    d: slabD,
    fill: "#ffffff",
    stroke: color,
    "stroke-width": 1.4,
    "stroke-linejoin": "round"
  }, g));

  // общее белое поле этажа
  el("path", { class: "cem-slab-fill", d: slabD, fill: "#ffffff" }, g);

  // помещения (сгруппированы в roomsLayer, чтобы поднимать ховерный блок над соседями)
  const roomsLayer = el("g", { class: "cem-rooms" }, g);
  const placeNodes = new Map();
  let pill = null;
  places.forEach((room) => {
    const rg = el("g", {
      class: "cem-place" + (room.muted ? " cem-place--muted" : ""),
      "data-place": room.id,
      tabindex: "0",
      role: "button",
      "aria-label": room.label
    }, roomsLayer);
    el("title", {}, rg).textContent = room.label;
    const inner = el("g", { class: "cem-place-inner" }, rg);
    if (!room.corridor) {
      const d = PDF_ROOMS[room.id] || roundedPath(room.poly.map(proj), 11);
      // плоская плита комнаты: не двигается и не меняется под курсором
      el("path", {
        class: "cem-room-side",
        d
      }, inner);
      const shapeEl = el("path", {
        class: "cem-room-shape",
        d,
        stroke: "#ffffff",
        "stroke-width": 8.4,
        "stroke-linejoin": "round"
      }, inner);
      // Статичная прозрачная зона наведения на весь будущий объём (плита + боковые грани).
      // Объём рисуется отдельным клоном, поэтому хит-зона никогда не меняется под курсором.
      const pts = samplePathPoints(shapeEl, 64);
      const baseArea = signedArea(pts);
      rg.__pts = pts;
      rg.__baseArea = baseArea;
      el("path", {
        class: "cem-room-hit",
        d: buildSideD(pts, baseArea, EXTRUDE_H) + raisedTopD(pts, EXTRUDE_H),
        fill: "transparent"
      }, inner);
    }
    room.anchorScreen = proj(room.pin || centroid(room.poly));
    if (room.pill) pill = drawClinicPill(g, color);
    else drawRoomLabel(inner, room);
    placeNodes.set(room.id, rg);
  });

  // блоки ядра — общие для всех этажей, точные контуры из макета:
  // верхний прямоугольник — лифт, нижний небольшой квадрат — туалет
  const cores = [];
  const coreGroups = [];
  PDF_CORES.forEach((d, i) => {
    const kind = i === 0 ? "lift" : "wc";
    const cg = el("g", { class: "cem-core", "data-core": kind }, g);
    const path = el("path", {
      class: "cem-core-shape",
      d,
      fill: "#e3e3e3"
    }, cg);
    // Зазор от соседних комнат без белой обводки. Ужатие вешаем на группу, а не на path:
    // на path работает анимация появления, которая иначе сбрасывает transform и даёт мигание.
    {
      const bb = path.getBBox();
      const k = 0.9;
      const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
      cg.setAttribute("transform", `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${k}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);
    }
    const [cx, cy] = centroid(samplePathPoints(path, 120));
    drawIcon(cg, kind, cx, cy, 30, "#8d979e");
    cores.push(path);
    coreGroups.push({ g: cg, kind });
  });

  // белая кромка внутри периметра: отступ комнат от внешней линии без раздувания внутренних зазоров
  el("path", {
    class: "cem-slab-rim",
    d: slabD,
    fill: "none",
    stroke: "#ffffff",
    "stroke-width": 16,
    "stroke-linejoin": "round"
  }, g);

  // непрерывная тонкая линия внешнего контура поверх всех блоков
  const outline = el("path", {
    class: "cem-slab-outline",
    d: slabD,
    fill: "none",
    stroke: "#d2d2d2",
    "stroke-width": 1.8,
    "stroke-linejoin": "round"
  }, g);

  return { g, plates, cores, coreGroups, outline, placeNodes, roomsLayer, slabD, pill };
}

export function initCemMap() {
  const root = $("[data-cem-map]");
  const svg = $("[data-cem-svg]", root || document);
  if (!root || !svg) return;

  const stage = svg.closest(".cem__stage") || root;
  const title = $("[data-cem-floor-title]", root);
  const sub = $("[data-cem-floor-sub]", root);
  const buttons = $$("[data-cem-floor-btn]", root);
  if (!buttons.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  svg.textContent = "";
  const floors = new Map(Object.entries(FLOORS).map(([id, places]) => [id, drawFloor(svg, id, places)]));

  // Единый viewBox по контуру здания — при смене этажа схема не прыгает.
  const projected = BUILDING.map(proj);
  const xs = projected.map((p) => p[0]);
  const ys = projected.map((p) => p[1]);
  const pad = 14;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  const vw = Math.max(...xs) - x0 + pad;
  const vh = Math.max(...ys) - y0 + pad;
  svg.setAttribute("viewBox", `${x0.toFixed(1)} ${y0.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  root.style.setProperty("--cem-map-ratio", (vw / vh).toFixed(4));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  // Подбираем каждой подписи позицию с запасом до границ помещения, контура этажа и блоков ядра
  function relayoutLabels() {
    floors.forEach((floor, floorId) => {
      const slabPoly = BUILDING.map(proj);
      const coresPoly = floor.cores.map((c) => samplePathPoints(c, 90));
      floor.placeNodes.forEach((rg, roomId) => {
        const room = FLOORS[floorId].find((r) => r.id === roomId);
        if (!room || room.corridor) return;
        const box = rg.querySelector(".cem-label-box");
        const shape = rg.querySelector(".cem-room-shape");
        if (!box || !shape) return;
        const b = box.getBBox();
        const poly = samplePathPoints(shape, 120);
        const pref = room.textPos || proj(room.pin || centroid(room.poly));
        const spot = findLabelSpot(poly, slabPoly, coresPoly, b.width, room.blockH || b.height, pref);
        if (spot) {
          const dx = spot[0] - (b.x + b.width / 2);
          const dy = spot[1] - (b.y + b.height / 2);
          const shift = `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`;
          box.setAttribute("transform", shift);
          room.labelScreenPos = spot;
          const clone = floor.g.querySelector(`.cem-place-clone[data-clone-for="${roomId}"]`);
          const cb = clone && clone.querySelector(".cem-label-box");
          if (cb) cb.setAttribute("transform", shift);
        }
      });
    });
  }

  relayoutLabels();
  if (document.fonts?.ready) document.fonts.ready.then(() => relayoutLabels());

  /* ---------- интерактивная подсказка помещения ---------- */
  const tip = document.createElement("div");
  tip.className = "cem-tip";
  tip.setAttribute("aria-hidden", "true");
  tip.innerHTML = '<div class="cem-tip__title"></div><div class="cem-tip__sub"></div>';
  stage.appendChild(tip);
  const tipTitle = $(".cem-tip__title", tip);
  const tipSub = $(".cem-tip__sub", tip);

  let currentId = "1";
  let hovered = null;
  let pinned = null;

  /* ---------- плавный объём комнаты: рисуется клоном поверх обводки, оригинал статичен ---------- */
  const extrudeCache = new Map();

  function applyExtrudeHeight(entry, h) {
    entry.h = h;
    // Боковые грани = исходный скруглённый контур с толстой обводкой по вертикали:
    // объём повторяет форму комнаты точно, без «ступенек» на скруглениях.
    entry.side.style.strokeWidth = `${h.toFixed(2)}px`;
    entry.side.style.transform = `translate(0px, ${(-h / 2).toFixed(2)}px)`;
    entry.shape.style.transform = `translate(0px, ${(-h).toFixed(2)}px)`;
    entry.clone.style.opacity = Math.min(1, h / (EXTRUDE_H * 0.4)).toFixed(3);
  }

  function animateExtrude(node, targetH) {
    const entry = extrudeCache.get(node);
    if (!entry) return;
    if (entry.raf) cancelAnimationFrame(entry.raf);
    entry.raf = 0;
    const from = entry.h;
    if (reduceMotion || Math.abs(from - targetH) < 0.05) {
      applyExtrudeHeight(entry, targetH);
      return;
    }
    const dur = targetH > from ? 380 : 300;
    let start = -1;
    const step = (now) => {
      if (start < 0) start = now;
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      const ease = 1 - Math.pow(1 - t, 3);
      applyExtrudeHeight(entry, from + (targetH - from) * ease);
      if (t < 1) entry.raf = requestAnimationFrame(step);
      else entry.raf = 0;
    };
    entry.raf = requestAnimationFrame(step);
  }

  function syncExtrusions() {
    floors.forEach((floor, floorId) => {
      floor.placeNodes.forEach((node) => {
        const target = node.classList.contains("is-hover") ? EXTRUDE_H : 0;
        // активный клон поднимаем самым верхним слоем: объём комнаты перекрывает и обводку, и лифт/туалет
        if (target > 0) {
          const entry = extrudeCache.get(node);
          if (entry && entry.clone.parentNode === floor.g) floor.g.appendChild(entry.clone);
        }
        animateExtrude(node, target);
      });
      // на 4 и -1 этаже лифт и туалет всегда остаются видимыми поверх объёма ховерной комнаты
      if (floorId === "4" || floorId === "-1") {
        floor.coreGroups.forEach(({ g }) => floor.g.appendChild(g));
      }
      // плашка с логотипом на 4 этаже тоже всегда поверх объёма
      if (floor.pill && floor.pill.parentNode === floor.g) floor.g.appendChild(floor.pill);
    });
  }

  function placeTipAt(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    let x = clientX - r.left;
    const y = clientY - r.top;
    const half = (tip.offsetWidth || 220) / 2;
    x = Math.max(half + 8, Math.min(r.width - half - 8, x));
    const below = y < (tip.offsetHeight || 70) + 64;
    tip.style.left = `${x.toFixed(1)}px`;
    tip.style.top = `${y.toFixed(1)}px`;
    tip.classList.toggle("cem-tip--below", below);
  }

  function positionTipForRoom(room, rg) {
    const pt = svg.createSVGPoint();
    const pos = room.labelScreenPos || room.anchorScreen;
    pt.x = pos[0];
    pt.y = pos[1];
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const p = pt.matrixTransform(ctm);
      placeTipAt(p.x, p.y);
      return;
    }
    const r = rg.getBoundingClientRect();
    placeTipAt(r.left + r.width / 2, r.top);
  }

  function setHover(room, rg, event) {
    clearHoverState();
    hovered = rg;
    const floor = floors.get(currentId);
    floor.g.classList.add("has-hover");
    rg.classList.add("is-hover");
    // оригинал остаётся на месте и служит только хит-зоной; яркий объём рисует клон выше обводки
    if (extrudeCache.has(rg)) rg.style.opacity = "0";
    tipTitle.textContent = room.label;
    tipSub.textContent = ROOM_NOTES[room.id] || FLOOR_META[currentId];
    tip.classList.add("is-visible");
    if (event && event.clientX) placeTipAt(event.clientX, event.clientY);
    else positionTipForRoom(room, rg);
    syncExtrusions();
  }

  function clearHoverState() {
    floors.forEach((floor) => {
      floor.g.classList.remove("has-hover");
      floor.placeNodes.forEach((node) => {
        node.classList.remove("is-hover");
        node.style.opacity = "";
      });
    });
    hovered = null;
    if (!pinned) tip.classList.remove("is-visible");
    syncExtrusions();
  }

  Object.entries(FLOORS).forEach(([floorId, places]) => {
    const floor = floors.get(floorId);
    places.forEach((room) => {
      const rg = floor.placeNodes.get(room.id);
      // прозрачная зона наведения для подписи в холле без залитой комнаты
      if (room.corridor) {
        const texts = $$(".cem-room-label", rg);
        const boxes = texts.map((t) => t.getBBox());
        const x1 = Math.min(...boxes.map((b) => b.x)) - 26;
        const x2 = Math.max(...boxes.map((b) => b.x + b.width)) + 26;
        const y1 = room.textPos[1] - 66;
        const y2 = room.textPos[1] + 26;
        el("rect", { class: "cem-hit-rect", x: x1, y: y1, width: x2 - x1, height: y2 - y1, fill: "transparent" }, rg);
      }

      const sideEl = $(".cem-room-side", rg);
      const shapeEl = $(".cem-room-shape", rg);
      if (sideEl && shapeEl && rg.__pts) {
        const inner = $(".cem-place-inner", rg);
        const clone = el("g", { class: "cem-place-clone", "data-clone-for": room.id, "pointer-events": "none" }, floor.g);
        clone.style.opacity = "0";
        Array.from(inner.childNodes).forEach((ch) => {
          if (!(ch.classList && ch.classList.contains("cem-room-hit"))) clone.appendChild(ch.cloneNode(true));
        });
        extrudeCache.set(rg, {
          clone,
          side: $(".cem-room-side", clone),
          shape: $(".cem-room-shape", clone),
          pts: rg.__pts,
          baseArea: rg.__baseArea,
          h: 0,
          raf: 0
        });
      }

      rg.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch" || currentId !== floorId) return;
        pinned = null;
        setHover(room, rg, e);
      });
      rg.addEventListener("pointermove", (e) => {
        if (hovered === rg && !pinned) placeTipAt(e.clientX, e.clientY);
      });
      rg.addEventListener("pointerleave", () => {
        if (hovered === rg && !pinned) clearHoverState();
      });
      rg.addEventListener("click", (e) => {
        if (currentId !== floorId) return;
        e.stopPropagation();
        if (pinned === rg) {
          pinned = null;
          clearHoverState();
        } else {
          pinned = rg;
          setHover(room, rg, null);
          positionTipForRoom(room, rg);
        }
      });
      rg.addEventListener("focus", () => {
        if (currentId !== floorId) return;
        setHover(room, rg, null);
        positionTipForRoom(room, rg);
      });
      rg.addEventListener("blur", () => {
        if (pinned !== rg) clearHoverState();
      });
    });

    // подсказки для серых блоков лифта и туалета
    floor.coreGroups.forEach(({ g, kind }) => {
      const titleText = kind === "lift" ? "Лифт" : "Туалет";
      const subText = kind === "lift" ? "Пассажирский лифт между этажами" : "Санузел для посетителей";
      g.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch" || currentId !== floorId) return;
        clearHoverState();
        tipTitle.textContent = titleText;
        tipSub.textContent = subText;
        tip.classList.add("is-visible");
        if (e.clientX) placeTipAt(e.clientX, e.clientY);
      });
      g.addEventListener("pointermove", (e) => {
        if (!pinned && currentId === floorId && tip.classList.contains("is-visible")) placeTipAt(e.clientX, e.clientY);
      });
      g.addEventListener("pointerleave", () => {
        if (!pinned) tip.classList.remove("is-visible");
      });
      g.addEventListener("click", (e) => {
        if (currentId !== floorId) return;
        e.stopPropagation();
        pinned = null;
        clearHoverState();
        tipTitle.textContent = titleText;
        tipSub.textContent = subText;
        tip.classList.add("is-visible");
        const r = g.getBoundingClientRect();
        placeTipAt(r.left + r.width / 2, r.top);
      });
    });
  });

  // Лифт и туалет — всегда верхним слоем: объём ховерной комнаты на 4 и -1 этаже их не перекрывает
  floors.forEach((floor) => {
    floor.coreGroups.forEach(({ g }) => floor.g.appendChild(g));
  });

  // страховка: уход курсора за пределы всей схемы всегда сбрасывает подсветку
  svg.addEventListener("pointerleave", () => {
    pinned = null;
    clearHoverState();
    tip.classList.remove("is-visible");
  });

  document.addEventListener("click", (e) => {
    if (pinned && !e.target.closest(".cem-place")) {
      pinned = null;
      clearHoverState();
    }
  });

  /* ---------- анимации появления и переключения слоями ---------- */
  function playFloorEnter(floor, dir = 1, withStack = false) {
    if (reduceMotion) return;
    const ease = "cubic-bezier(.16, 1, .3, 1)";
    const dy = dir >= 0 ? 105 : -105;
    floor.g.animate([
      { opacity: 0, transform: `translate(${(-dir * 22).toFixed(0)}px, ${dy}px) scale(.9)` },
      { opacity: 1, transform: "translate(0px, 0px) scale(1)" }
    ], { duration: 680, easing: ease });

    // комнаты поднимаются по очереди, как плиты в стопке
    const inners = $$(".cem-place-inner", floor.g);
    inners.forEach((node, i) => {
      node.animate([
        { opacity: 0, transform: `translate(0px, ${dir >= 0 ? 34 : -34}px)` },
        { opacity: 1, transform: "translate(0px, 0px)" }
      ], { duration: 560, delay: 90 + i * 45, easing: ease, fill: "backwards" });
    });

    floor.cores.forEach((core) => {
      core.animate([
        { opacity: 0, transform: "translate(0px, 18px)" },
        { opacity: 1, transform: "translate(0px, 0px)" }
      ], { duration: 520, delay: 170, easing: ease, fill: "backwards" });
    });

    // прорисовка внешнего тонкого контура
    const len = floor.outline.getTotalLength();
    if (len) {
      floor.outline.style.strokeDasharray = `${len}`;
      const draw = floor.outline.animate([
        { strokeDashoffset: len, opacity: 0.3 },
        { strokeDashoffset: 0, opacity: 1 }
      ], { duration: 900, easing: ease });
      draw.finished.then(() => { floor.outline.style.strokeDasharray = ""; }).catch(() => {});
    }

    if (withStack) {
      floor.plates.forEach((plate, i) => {
        const startY = (dir >= 0 ? 1 : -1) * (54 + i * 26);
        plate.animate([
          { opacity: 0, transform: `translate(0px, ${startY}px)` },
          { opacity: 0.45 - i * 0.14, offset: 0.3, transform: `translate(0px, ${startY * 0.65}px)` },
          { opacity: 0, transform: "translate(0px, 0px)" }
        ], { duration: 760, delay: i * 40, easing: ease });
      });
    }
  }

  function playFloorLeave(floor, dir = 1) {
    if (reduceMotion) return;
    const dy = dir >= 0 ? -70 : 70;
    floor.g.style.visibility = "visible";
    const anim = floor.g.animate([
      { opacity: 1, transform: "translate(0px, 0px) scale(1)" },
      { opacity: 0, transform: `translate(${(dir * 18).toFixed(0)}px, ${dy}px) scale(.94)` }
    ], { duration: 360, easing: "cubic-bezier(.4, 0, 1, 1)" });
    const cleanup = () => { floor.g.style.visibility = ""; };
    anim.finished.then(cleanup).catch(cleanup);
  }

  function animateHeadings() {
    if (reduceMotion) return;
    [title, sub].forEach((node, i) => {
      if (!node) return;
      node.animate([
        { opacity: 0, transform: "translate(0px, 12px)" },
        { opacity: 1, transform: "translate(0px, 0px)" }
      ], { duration: 480, delay: i * 50, easing: "cubic-bezier(.16, 1, .3, 1)" });
    });
  }

  function show(id, initial = false) {
    if (!floors.has(id)) id = "1";
    const prevId = currentId;
    const dir = prevId && prevId !== id ? FLOOR_LEVEL[id] - FLOOR_LEVEL[prevId] : 1;
    currentId = id;

    pinned = null;
    clearHoverState();
    tip.classList.remove("is-visible");

    floors.forEach((floor, key) => {
      floor.g.getAnimations().forEach((a) => a.cancel());
      floor.g.style.visibility = "";
      floor.g.classList.toggle("is-current", key === id);
      if ("inert" in floor.g) floor.g.inert = key !== id;
      if (!initial && key === prevId && key !== id) playFloorLeave(floor, dir);
    });

    buttons.forEach((btn) => {
      const active = btn.dataset.cemFloorBtn === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    root.style.setProperty("--floor-color", FLOOR_COLORS[id]);
    if (title) title.textContent = `${id === "-1" ? "−1" : id} Этаж`;
    if (sub) sub.textContent = FLOOR_META[id] || "";
    svg.setAttribute("aria-label", `Схема ${id} этажа ЦЭМ: ${FLOORS[id].map((p) => p.label).join(", ")}`);

    if (!initial && prevId !== id) {
      playFloorEnter(floors.get(id), dir, true);
      animateHeadings();
    }
  }

  buttons.forEach((btn) => {
    btn.style.setProperty("--btn-color", FLOOR_COLORS[btn.dataset.cemFloorBtn] || "#34c5cf");
    btn.addEventListener("click", () => show(btn.dataset.cemFloorBtn));
    btn.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const index = buttons.indexOf(btn);
      const next = buttons[(index + step + buttons.length) % buttons.length];
      next.focus();
      show(next.dataset.cemFloorBtn);
    });
  });

  const initial = buttons.find((b) => b.classList.contains("is-active")) || buttons.find((b) => b.dataset.cemFloorBtn === "4") || buttons[0];
  show(initial.dataset.cemFloorBtn, true);

  // Первая сборка схемы слоями — когда блок появляется в области видимости
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          playFloorEnter(floors.get(currentId), 1, true);
          animateHeadings();
          io.disconnect();
        }
      });
    }, { threshold: 0.25 });
    io.observe(root);
  }

  /* ---------- лёгкий параллакс сцены за курсором ---------- */
  if (finePointer && !reduceMotion) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const tick = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      svg.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(tick);
      else {
        svg.style.transform = tx || ty ? `translate3d(${tx}px, ${ty}px, 0)` : "";
        raf = 0;
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    stage.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 14;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 10;
      kick();
    });
    stage.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      kick();
    });
  }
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
