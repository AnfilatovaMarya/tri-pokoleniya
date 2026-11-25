/*
  «Посмотрите клинику изнутри» — интерактивный осмотр широкого рендера интерьера.

  Исходный кадр — обычная (прямолинейная) картинка с горизонтальным углом обзора data-fov.
  WebGL-шейдер для каждого пикселя строит луч взгляда (поворот yaw / pitch, приближение fov)
  и находит точку на кадре — получается честная перспектива, как при повороте головы.
  Повернуться можно только в пределах кадра. Когда появятся настоящие 360-панорамы (2:1),
  меняется только формула в шейдере.

  Разметка: [data-interior-tour] > img.tour__img (запасной вариант), canvas.tour__canvas,
  [data-tour-pin][data-u][data-v] — метки, [data-tour-zoom="in|out"], [data-tour-fullscreen], [data-tour-hint].
  Без WebGL или при открытии с диска (браузер не отдаёт картинку в WebGL) остаётся обычное фото.
*/

import { $, $$ } from "../utils/dom.js";
import { reducedMotion } from "../utils/media.js";

const VERT = "attribute vec2 p;varying vec2 s;void main(){s=p;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 s;uniform sampler2D img;
uniform float yaw,pitch,tf,asp,tanH,tanV;
void main(){
  vec3 d=normalize(vec3(s.x*tf*asp,s.y*tf,1.));
  float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);
  float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
  vec2 uv=vec2(.5+(d.x/d.z)/(2.*tanH),.5-(d.y/d.z)/(2.*tanV));
  if(d.z<=0.||uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(.97,.97,.97,1.);return;}
  gl_FragColor=texture2D(img,uv);
}`;

const FOV_START = 62 * Math.PI / 180;
const FOV_MIN = 26 * Math.PI / 180;

export function initInteriorTour() {
  $$("[data-interior-tour]").forEach(setup);
}

function setup(root) {
  const img = $(".tour__img", root);
  const canvas = $(".tour__canvas", root);
  if (!img || !canvas || location.protocol === "file:") return;

  const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false });
  if (!gl) return;

  const srcFov = (parseFloat(root.dataset.fov) || 100) * Math.PI / 180;
  const tanH = Math.tan(srcFov / 2);
  let tanV = tanH / 2;

  // --- шейдер
  const shader = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);

  // --- состояние камеры: текущее и целевое (плавное догоняние)
  const cam = { yaw: 0, pitch: 0, fov: FOV_START };
  const target = { yaw: 0, pitch: 0, fov: FOV_START };
  let fovMax = FOV_START;
  let ready = false;
  let touched = false;
  let visible = false;
  const t0 = performance.now();

  const aspect = () => canvas.width / Math.max(1, canvas.height);

  const viewDir = (ax, ay, s) => {
    const tf = Math.tan(s.fov / 2);
    let x = ax * tf * aspect(), y = ay * tf, z = 1;
    const l = Math.hypot(x, y, z);
    x /= l; y /= l; z /= l;
    const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
    [y, z] = [y * cp + z * sp, -y * sp + z * cp];
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    return [x, y, z];
  };
  const fits = (s) => {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const [x, y, z] = viewDir(a, b, s);
      if (z <= 0) return false;
      const uu = 0.5 + (x / z) / (2 * tanH);
      const vv = 0.5 - (y / z) / (2 * tanV);
      if (uu < -0.001 || uu > 1.001 || vv < -0.001 || vv > 1.001) return false;
    }
    return true;
  };
  // наибольший угол, при котором окно целиком помещается в кадр
  const computeFovMax = () => {
    const s = { yaw: 0, pitch: 0, fov: 1.6 };
    for (let i = 0; i < 80 && !fits(s); i++) s.fov *= 0.97;
    fovMax = s.fov;
  };
  const clampTarget = () => {
    target.fov = Math.min(fovMax, Math.max(FOV_MIN, target.fov));
    const s = { ...target };
    for (let i = 0; i < 60 && !fits(s); i++) { s.yaw *= 0.93; s.pitch *= 0.93; }
    target.yaw = s.yaw;
    target.pitch = s.pitch;
  };

  // --- метки
  const pins = $$("[data-tour-pin]", root).map((el) => ({
    el, u: parseFloat(el.dataset.u), v: parseFloat(el.dataset.v), btn: $(".tour-pin__dot", el),
  }));
  const closePins = (except) => pins.forEach((p) => {
    if (p === except) return;
    p.el.classList.remove("is-open");
    p.btn.setAttribute("aria-expanded", "false");
  });
  pins.forEach((p) => {
    p.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !p.el.classList.contains("is-open");
      closePins(p);
      p.el.classList.toggle("is-open", open);
      p.btn.setAttribute("aria-expanded", String(open));
      stopIdle();
    });
  });
  root.addEventListener("click", (e) => { if (!e.target.closest("[data-tour-pin]")) closePins(); });

  const project = (uu, vv) => {
    let x = (uu - 0.5) * 2 * tanH, y = -(vv - 0.5) * 2 * tanV, z = 1;
    const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    const cp = Math.cos(-cam.pitch), sp = Math.sin(-cam.pitch);
    [y, z] = [y * cp + z * sp, -y * sp + z * cp];
    if (z <= 0) return null;
    const tf = Math.tan(cam.fov / 2);
    return [(x / z / (tf * aspect()) + 1) / 2, (1 - y / z / tf) / 2];
  };

  // --- текстура
  const tex = gl.createTexture();
  const source = new Image();
  source.decoding = "async";
  source.onload = () => {
    tanV = tanH / (source.naturalWidth / source.naturalHeight);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    } catch {
      return; // картинку нельзя отдать в WebGL — остаётся обычное фото
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1f(u("tanH"), tanH);
    gl.uniform1f(u("tanV"), tanV);
    resize();
    target.fov = cam.fov = fovMax;
    ready = true;
    root.classList.add("is-live");
  };
  // берём самый крупный вариант из srcset
  const sources = (img.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
  source.src = sources[sources.length - 1] || img.currentSrc || img.src;

  // --- размер
  function resize() {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    const w = root.clientWidth, h = root.clientHeight;
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    gl.viewport(0, 0, canvas.width, canvas.height);
    computeFovMax();
    clampTarget();
  }
  new ResizeObserver(() => { if (ready) resize(); }).observe(root);

  // --- отрисовка (только когда блок на экране)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(frame);
  }, { rootMargin: "100px" }).observe(root);

  function frame(now) {
    if (!visible) return;
    if (ready) {
      if (!touched && !reducedMotion.matches) {
        target.yaw = Math.sin((now - t0) / 4200) * 0.4;
        clampTarget();
      }
      cam.yaw += (target.yaw - cam.yaw) * 0.08;
      cam.pitch += (target.pitch - cam.pitch) * 0.08;
      cam.fov += (target.fov - cam.fov) * 0.1;
      gl.uniform1f(u("yaw"), cam.yaw);
      gl.uniform1f(u("pitch"), cam.pitch);
      gl.uniform1f(u("tf"), Math.tan(cam.fov / 2));
      gl.uniform1f(u("asp"), aspect());
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      pins.forEach((p) => {
        const q = project(p.u, p.v);
        const show = q && q[0] > 0.03 && q[0] < 0.97 && q[1] > 0.06 && q[1] < 0.94;
        p.el.classList.toggle("is-out", !show);
        if (show) p.el.style.transform = `translate(${q[0] * root.clientWidth}px, ${q[1] * root.clientHeight}px)`;
      });
    }
    requestAnimationFrame(frame);
  }

  // --- управление
  const hint = $("[data-tour-hint]", root);
  function stopIdle() {
    touched = true;
    hint?.classList.add("is-hidden");
  }

  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (!ready) return;
    drag = { x: e.clientX, y: e.clientY, yaw: target.yaw, pitch: target.pitch, id: e.pointerId, moved: false };
    stopIdle();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    // на телефоне вертикальный жест оставляем прокрутке страницы
    if (!drag.moved) {
      if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      canvas.setPointerCapture(e.pointerId);
      root.classList.add("is-dragging");
    }
    const k = cam.fov / root.clientHeight;
    target.yaw = drag.yaw - dx * k;
    target.pitch = drag.pitch + dy * k;
    clampTarget();
  });
  const end = () => { drag = null; root.classList.remove("is-dragging"); };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  $$("[data-tour-zoom]", root).forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    stopIdle();
    target.fov *= b.dataset.tourZoom === "in" ? 0.8 : 1.25;
    clampTarget();
  }));

  const fs = $("[data-tour-fullscreen]", root);
  if (fs && root.requestFullscreen) {
    fs.addEventListener("click", (e) => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen().catch(() => {});
    });
  } else if (fs) {
    fs.hidden = true;
  }
}
