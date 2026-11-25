/*
  «Посмотрите клинику изнутри» — интерактивный осмотр широкого рендера интерьера.

  Два режима, управление одинаковое (перетаскивание, кнопки +/−, во весь экран, метки):
  1. WebGL — перспективный «поворот головы»: шейдер для каждого пикселя строит луч взгляда
     (yaw / pitch / fov) и находит точку на исходном кадре с углом обзора data-fov.
  2. Плоский режим — картинка двигается и масштабируется (transform). Включается сам,
     если WebGL недоступен или браузер не даёт отдать картинку в WebGL
     (открытие с диска, картинка с другого домена без CORS).

  Разметка: [data-interior-tour] > img.tour__img, canvas.tour__canvas,
  [data-tour-pin][data-u][data-v] — метки (доли ширины и высоты кадра),
  [data-tour-zoom="in|out"], [data-tour-fullscreen], [data-tour-hint].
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

export function initInteriorTour() {
  $$("[data-interior-tour]").forEach(setup);
}

function setup(root) {
  const img = $(".tour__img", root);
  const canvas = $(".tour__canvas", root);
  if (!img) return;

  const hint = $("[data-tour-hint]", root);
  const pins = $$("[data-tour-pin]", root).map((el) => ({
    el, u: parseFloat(el.dataset.u), v: parseFloat(el.dataset.v), btn: $(".tour-pin__dot", el),
  }));

  let mode = null; // "gl" | "flat"
  let touched = false;
  let visible = false;
  const t0 = performance.now();

  const W = () => root.clientWidth;
  const H = () => root.clientHeight;

  /* ---------------- плоский режим ---------------- */
  const flat = {
    zoom: 1, tz: 1, x: 0, tx: 0, y: 0, ty: 0,
    size() {
      const a = (img.naturalWidth || 2) / (img.naturalHeight || 1);
      // базовый размер: картинка по высоте окна, но не уже окна
      let bw = H() * a, bh = H();
      if (bw < W() * 1.15) { bw = W() * 1.15; bh = bw / a; }
      return [bw * this.zoom, bh * this.zoom];
    },
    clamp() {
      this.tz = Math.min(3, Math.max(1, this.tz));
      const a = (img.naturalWidth || 2) / (img.naturalHeight || 1);
      let bw = H() * a, bh = H();
      if (bw < W() * 1.15) { bw = W() * 1.15; bh = bw / a; }
      const dw = bw * this.tz, dh = bh * this.tz;
      this.tx = Math.min(0, Math.max(W() - dw, this.tx));
      this.ty = Math.min(0, Math.max(H() - dh, this.ty));
    },
    center() {
      const [dw, dh] = this.size();
      this.x = this.tx = (W() - dw) / 2;
      this.y = this.ty = (H() - dh) / 2;
      this.clamp();
    },
    drag(dx, dy, start) {
      this.tx = start.x + dx;
      this.ty = start.y + dy;
      this.clamp();
    },
    zoomBy(k) {
      // масштаб относительно центра окна
      const cx = W() / 2, cy = H() / 2;
      const nz = Math.min(3, Math.max(1, this.tz * k));
      const r = nz / this.tz;
      this.tx = cx - (cx - this.tx) * r;
      this.ty = cy - (cy - this.ty) * r;
      this.tz = nz;
      this.clamp();
    },
    idle(now) {
      const [dw] = this.size();
      const range = W() - dw;
      this.tx = range / 2 + Math.sin((now - t0) / 4200) * range * 0.35;
      this.clamp();
    },
    start() { return { x: this.tx, y: this.ty }; },
    render() {
      this.zoom += (this.tz - this.zoom) * 0.12;
      this.x += (this.tx - this.x) * 0.12;
      this.y += (this.ty - this.y) * 0.12;
      const [dw, dh] = this.size();
      img.style.width = `${dw}px`;
      img.style.height = `${dh}px`;
      img.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
      return (u, v) => [(this.x + u * dw) / W(), (this.y + v * dh) / H()];
    },
  };

  /* ---------------- WebGL-режим ---------------- */
  const FOV_MIN = 26 * Math.PI / 180;
  const srcFov = (parseFloat(root.dataset.fov) || 100) * Math.PI / 180;
  const tanH = Math.tan(srcFov / 2);
  let tanV = tanH / 2;
  let gl = null, uni = null;

  const glv = {
    cam: { yaw: 0, pitch: 0, fov: 1 },
    tgt: { yaw: 0, pitch: 0, fov: 1 },
    fovMax: 1,
    aspect: () => canvas.width / Math.max(1, canvas.height),
    dir(ax, ay, s) {
      const tf = Math.tan(s.fov / 2);
      let x = ax * tf * this.aspect(), y = ay * tf, z = 1;
      const l = Math.hypot(x, y, z);
      x /= l; y /= l; z /= l;
      const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
      [y, z] = [y * cp + z * sp, -y * sp + z * cp];
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
      [x, z] = [x * cy + z * sy, -x * sy + z * cy];
      return [x, y, z];
    },
    fits(s) {
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const [x, y, z] = this.dir(a, b, s);
        if (z <= 0) return false;
        const uu = 0.5 + (x / z) / (2 * tanH);
        const vv = 0.5 - (y / z) / (2 * tanV);
        if (uu < -0.001 || uu > 1.001 || vv < -0.001 || vv > 1.001) return false;
      }
      return true;
    },
    clamp() {
      this.tgt.fov = Math.min(this.fovMax, Math.max(FOV_MIN, this.tgt.fov));
      const s = { ...this.tgt };
      for (let i = 0; i < 60 && !this.fits(s); i++) { s.yaw *= 0.93; s.pitch *= 0.93; }
      this.tgt.yaw = s.yaw;
      this.tgt.pitch = s.pitch;
    },
    resize() {
      const r = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W() * r);
      canvas.height = Math.round(H() * r);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const s = { yaw: 0, pitch: 0, fov: 1.6 };
      for (let i = 0; i < 80 && !this.fits(s); i++) s.fov *= 0.97;
      this.fovMax = s.fov;
      this.clamp();
    },
    center() {
      this.resize();
      this.cam.fov = this.tgt.fov = this.fovMax;
    },
    drag(dx, dy, start) {
      const k = this.cam.fov / H();
      this.tgt.yaw = start.yaw - dx * k;
      this.tgt.pitch = start.pitch + dy * k;
      this.clamp();
    },
    zoomBy(k) {
      this.tgt.fov /= k;
      this.clamp();
    },
    idle(now) {
      this.tgt.yaw = Math.sin((now - t0) / 4200) * 0.4;
      this.clamp();
    },
    start() { return { yaw: this.tgt.yaw, pitch: this.tgt.pitch }; },
    render() {
      const c = this.cam, t = this.tgt;
      c.yaw += (t.yaw - c.yaw) * 0.08;
      c.pitch += (t.pitch - c.pitch) * 0.08;
      c.fov += (t.fov - c.fov) * 0.1;
      gl.uniform1f(uni.yaw, c.yaw);
      gl.uniform1f(uni.pitch, c.pitch);
      gl.uniform1f(uni.tf, Math.tan(c.fov / 2));
      gl.uniform1f(uni.asp, this.aspect());
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return (uu, vv) => {
        let x = (uu - 0.5) * 2 * tanH, y = -(vv - 0.5) * 2 * tanV, z = 1;
        const cy = Math.cos(-c.yaw), sy = Math.sin(-c.yaw);
        [x, z] = [x * cy + z * sy, -x * sy + z * cy];
        const cp = Math.cos(-c.pitch), sp = Math.sin(-c.pitch);
        [y, z] = [y * cp + z * sp, -y * sp + z * cp];
        if (z <= 0) return null;
        const tf = Math.tan(c.fov / 2);
        return [(x / z / (tf * this.aspect()) + 1) / 2, (1 - y / z / tf) / 2];
      };
    },
  };

  function tryWebGL(source) {
    if (!canvas) return false;
    try {
      gl = canvas.getContext("webgl", { antialias: false });
      if (!gl) return false;
      const sh = (type, src) => {
        const o = gl.createShader(type);
        gl.shaderSource(o, src);
        gl.compileShader(o);
        return o;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uni = {};
      ["yaw", "pitch", "tf", "asp", "tanH", "tanV"].forEach((n) => { uni[n] = gl.getUniformLocation(prog, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source); // бросит ошибку, если картинка «чужая»
      if (gl.getError() !== gl.NO_ERROR) return false;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      tanV = tanH / (source.naturalWidth / source.naturalHeight);
      gl.uniform1f(uni.tanH, tanH);
      gl.uniform1f(uni.tanV, tanV);
      return true;
    } catch {
      return false;
    }
  }

  function startFlat() {
    mode = "flat";
    root.classList.add("is-live", "is-flat");
    flat.center();
    pinsReady();
  }

  function startGL() {
    mode = "gl";
    root.classList.add("is-live", "is-gl");
    glv.center();
    pinsReady();
  }

  const ctrl = () => (mode === "gl" ? glv : flat);

  // самый крупный вариант из srcset
  const srcs = (img.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
  const bestSrc = srcs[srcs.length - 1] || img.currentSrc || img.src;

  function boot() {
    if (location.protocol === "file:" || !canvas) {
      whenLoaded(img, startFlat);
      return;
    }
    const source = new Image();
    source.crossOrigin = "anonymous";
    source.onload = () => (tryWebGL(source) ? startGL() : startFlat());
    source.onerror = () => whenLoaded(img, startFlat);
    source.src = new URL(bestSrc, document.baseURI).href;
  }

  // не грузим крупную картинку, пока блок далеко от экрана
  let booted = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !booted) {
      booted = true;
      if (img.loading === "lazy") img.loading = "eager";
      boot();
    }
    if (visible) requestAnimationFrame(frame);
  }, { rootMargin: "300px" }).observe(root);

  new ResizeObserver(() => {
    if (mode === "gl") glv.resize();
    if (mode === "flat") flat.clamp();
  }).observe(root);

  /* ---------------- кадр ---------------- */
  function frame(now) {
    if (!visible) return;
    if (mode) {
      if (!touched && !reducedMotion.matches) ctrl().idle(now);
      const project = ctrl().render();
      pins.forEach((p) => {
        const q = project(p.u, p.v);
        const show = q && q[0] > 0.03 && q[0] < 0.97 && q[1] > 0.06 && q[1] < 0.92;
        p.el.classList.toggle("is-out", !show);
        if (show) p.el.style.transform = `translate(${q[0] * W()}px, ${q[1] * H()}px)`;
      });
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- метки ---------------- */
  function pinsReady() {
    const closeAll = (except) => pins.forEach((p) => {
      if (p === except) return;
      p.el.classList.remove("is-open");
      p.btn.setAttribute("aria-expanded", "false");
    });
    pins.forEach((p) => p.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !p.el.classList.contains("is-open");
      closeAll(p);
      p.el.classList.toggle("is-open", open);
      p.btn.setAttribute("aria-expanded", String(open));
      stopIdle();
    }));
    root.addEventListener("click", (e) => { if (!e.target.closest("[data-tour-pin]")) closeAll(); });
  }

  /* ---------------- управление ---------------- */
  function stopIdle() {
    touched = true;
    hint?.classList.add("is-hidden");
  }

  const surface = $(".tour__surface", root) || root;
  let drag = null;
  surface.addEventListener("pointerdown", (e) => {
    if (!mode || e.target.closest("button, a, .tour-pin__card")) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, start: ctrl().start() };
  });
  surface.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      // на телефоне вертикальный жест оставляем прокрутке страницы
      if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      stopIdle();
      try { surface.setPointerCapture(e.pointerId); } catch { /* ничего */ }
      root.classList.add("is-dragging");
    }
    e.preventDefault();
    ctrl().drag(dx, dy, drag.start);
  });
  const end = () => { drag = null; root.classList.remove("is-dragging"); };
  surface.addEventListener("pointerup", end);
  surface.addEventListener("pointercancel", end);
  surface.addEventListener("dragstart", (e) => e.preventDefault());

  $$("[data-tour-zoom]", root).forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!mode) return;
    stopIdle();
    ctrl().zoomBy(b.dataset.tourZoom === "in" ? 1.25 : 0.8);
  }));

  const fs = $("[data-tour-fullscreen]", root);
  const canFs = root.requestFullscreen || root.webkitRequestFullscreen;
  if (fs && canFs) {
    fs.addEventListener("click", (e) => {
      e.stopPropagation();
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        const p = canFs.call(root);
        if (p && p.catch) p.catch(() => {});
      }
    });
  } else if (fs) {
    fs.hidden = true;
  }
}

function whenLoaded(img, cb) {
  if (img.complete && img.naturalWidth) cb();
  else img.addEventListener("load", cb, { once: true });
}
