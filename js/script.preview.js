/* Сборка для просмотра с диска (file://). Не редактировать: исходники в js/, пересборка — npm run build:preview */
(() => {
  // js/utils/viewport.js
  function initViewport() {
    const root = document.documentElement;
    const update = () => {
      const scrollbar = window.innerWidth - root.clientWidth;
      root.style.setProperty("--scrollbar", `${scrollbar}px`);
    };
    update();
    window.addEventListener("resize", update);
  }

  // js/utils/typograph.js
  var SHORT_WORDS = [
    "\u0432",
    "\u0432\u043E",
    "\u0438",
    "\u043A",
    "\u043A\u043E",
    "\u0441",
    "\u0441\u043E",
    "\u0443",
    "\u043E",
    "\u043E\u0431",
    "\u043E\u0431\u043E",
    "\u0430",
    "\u043D\u0430",
    "\u043F\u043E",
    "\u0437\u0430",
    "\u0438\u0437",
    "\u043E\u0442",
    "\u0434\u043E",
    "\u043D\u0435",
    "\u043D\u0438",
    "\u043D\u043E",
    "\u0434\u0430",
    "\u0434\u043B\u044F",
    "\u043F\u0440\u0438",
    "\u0431\u0435\u0437",
    "\u043F\u043E\u0434",
    "\u043D\u0430\u0434",
    "\u043F\u0440\u043E",
    "\u0447\u0442\u043E",
    "\u043A\u0430\u043A",
    "\u0438\u043B\u0438",
    "\u044F",
    "\u043C\u044B",
    "\u0432\u044B",
    "\u044D\u0442\u043E",
    "\u0438\u0445",
    "\u0435\u0451",
    "\u0435\u0435",
    "\u0432\u0430\u0448",
    "\u0432\u0441\u0435",
    "\u0432\u0441\u0451"
  ];
  var NBSP = "\xA0";
  var SHORT_WORD_RE = new RegExp(`(^|[\\s${NBSP}(\xAB"\u2014])(${SHORT_WORDS.join("|")}) +(?=\\S)`, "gi");
  var DASH_RE = / +—/g;
  var SKIP = "script, style, svg, textarea, select, option, input, code, pre";
  function typograph(text) {
    let result = text;
    for (let i = 0; i < 3; i += 1) {
      result = result.replace(SHORT_WORD_RE, (_, before, word) => `${before}${word}${NBSP}`);
    }
    return result.replace(DASH_RE, `${NBSP}\u2014`);
  }
  function initTypograph(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node2) => node2.parentElement && node2.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let node = walker.nextNode();
    while (node) {
      const fixed = typograph(node.nodeValue);
      if (fixed !== node.nodeValue) node.nodeValue = fixed;
      node = walker.nextNode();
    }
  }

  // js/utils/dom.js
  var $ = (selector, root = document) => root.querySelector(selector);
  var $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // js/components/page-start.js
  function initPageStart({ onReady } = {}) {
    const video = $("[data-hero-video]");
    const start = () => {
      document.body.classList.add("is-ready");
      $$("#hero [data-split], #hero [data-reveal]").forEach((el2, i) => {
        setTimeout(() => el2.classList.add("is-visible"), 100 + i * 70);
      });
      video == null ? void 0 : video.play().catch(() => {
      });
      onReady == null ? void 0 : onReady();
    };
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1e3))]).then(start);
  }

  // js/components/reveal.js
  function initReveal() {
    const targets = $$("[data-reveal], [data-split]").filter(
      (el2) => !el2.closest("#hero") && !el2.classList.contains("is-visible")
    );
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el2) => el2.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 }
    );
    targets.forEach((el2) => observer.observe(el2));
  }

  // js/components/mobile-menu.js
  function initMobileMenu() {
    const toggle = $("[data-menu-toggle]");
    const menu = $("[data-mobile-menu]");
    if (!toggle || !menu) return;
    const setOpen = (open2) => {
      document.body.classList.toggle("is-menu-open", open2);
      toggle.setAttribute("aria-expanded", String(open2));
    };
    toggle.addEventListener("click", () => setOpen(!document.body.classList.contains("is-menu-open")));
    $$("a", menu).forEach((link) => link.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }

  // js/utils/frame.js
  var frameCallbacks = /* @__PURE__ */ new Set();
  var frameRunning = false;
  function tick() {
    frameCallbacks.forEach((cb) => cb());
    requestAnimationFrame(tick);
  }
  function onFrame(callback) {
    frameCallbacks.add(callback);
    if (!frameRunning) {
      frameRunning = true;
      requestAnimationFrame(tick);
    }
    return () => frameCallbacks.delete(callback);
  }

  // js/components/side-nav.js
  function initSideNav() {
    const nav = $("[data-side-nav]");
    if (!nav) return;
    const inner = nav.firstElementChild;
    const links = $$("a[href^='#']", nav);
    const sections = links.map((link) => $(link.getAttribute("href")));
    const blockers = $$("[data-hide-side-nav]");
    onFrame(() => {
      const line = window.innerHeight * 0.45;
      let current = 0;
      let bestTop = -Infinity;
      sections.forEach((section, i) => {
        if (!section) return;
        const top = section.getBoundingClientRect().top;
        if (top < line && top > bestTop) {
          bestTop = top;
          current = i;
        }
      });
      links.forEach((link, i) => link.classList.toggle("is-active", i === current));
      const box = inner.getBoundingClientRect();
      const covered = blockers.some((el2) => {
        const r = el2.getBoundingClientRect();
        return r.top < box.bottom && r.bottom > box.top;
      });
      nav.classList.toggle("is-hidden", covered);
    });
  }

  // js/utils/media.js
  var desktopQuery = window.matchMedia("(min-width: 1100px)");
  var isDesktop = () => desktopQuery.matches;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function remToPx(value) {
    return value * parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  // js/components/cem-badge.js
  function initCemBadge() {
    const badge = $("[data-cem-badge]");
    const mini = $("[data-cem-mini]");
    if (!badge || !mini) return;
    let shown = false;
    onFrame(() => {
      const gone = isDesktop() && badge.getBoundingClientRect().bottom <= $("#header").offsetHeight;
      if (gone === shown) return;
      shown = gone;
      mini.classList.toggle("is-visible", gone);
      mini.tabIndex = gone ? 0 : -1;
    });
  }

  // js/components/header-search.js
  function initHeaderSearch() {
    var _a;
    const header = $("#header");
    const form = $("[data-header-search]");
    const openBtn = $("[data-search-open]");
    if (!header || !form || !openBtn) return;
    const input = $("input", form);
    const focusables = $$("input, button", form);
    function toggle(open2) {
      header.classList.toggle("is-search-open", open2);
      openBtn.setAttribute("aria-expanded", String(open2));
      focusables.forEach((el2) => {
        el2.tabIndex = open2 ? 0 : -1;
      });
      if (open2) setTimeout(() => input.focus({ preventScroll: true }), 120);
      else openBtn.focus({ preventScroll: true });
    }
    openBtn.addEventListener("click", () => toggle(true));
    (_a = $("[data-search-close]", form)) == null ? void 0 : _a.addEventListener("click", () => toggle(false));
    form.addEventListener("submit", (e) => {
      if (!input.value.trim()) {
        e.preventDefault();
        input.focus();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && header.classList.contains("is-search-open")) toggle(false);
    });
    document.addEventListener("pointerdown", (e) => {
      if (header.classList.contains("is-search-open") && !header.contains(e.target)) toggle(false);
    });
  }

  // js/components/ai-sphere.js
  var VS = "attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }";
  var FS = `
precision highp float;
varying vec2 uv;
uniform float T;
uniform vec2 M;      // \u043A\u0443\u0440\u0441\u043E\u0440 (-1..1)

const float PI = 3.14159265;

mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }

float hash(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }

// \u0442\u043E\u043D\u043A\u0430\u044F \u043F\u043B\u0451\u043D\u043A\u0430: \u0440\u0430\u0434\u0443\u0436\u043D\u044B\u0435 \u043F\u0435\u0440\u0435\u043B\u0438\u0432\u044B
vec3 irid(float x){
  return 0.5 + 0.5*cos(6.28318*(x + vec3(0.0, 0.33, 0.67)));
}

// \u043C\u044F\u0433\u043A\u0430\u044F \xAB\u043F\u043E\u0434\u0443\u0448\u043A\u0430\xBB \u2014 \u0441\u043A\u0440\u0443\u0433\u043B\u0451\u043D\u043D\u044B\u0439 \u043A\u0443\u0431
float sdRound(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b; return length(max(q,0.)) + min(max(q.x,max(q.y,q.z)),0.) - r; }

vec2 sph(vec3 ro, vec3 rd, float r){
  float b = dot(ro, rd), c = dot(ro, ro) - r*r, h = b*b - c;
  if (h < 0.) return vec2(-1.);
  h = sqrt(h); return vec2(-b - h, -b + h);
}

void main(){
  vec2 q = uv * 1.12;
  vec3 ro = vec3(0., 0., 4.2);
  vec3 rd = normalize(vec3(q, -3.6));

  vec2 hs = sph(ro, rd, 1.0);
  if (hs.x < 0.) { gl_FragColor = vec4(0.); return; }

  float t = T;
  // \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0435\u0433\u043E \u043E\u0431\u044A\u0435\u043A\u0442\u0430 \u0438 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B (\u0446\u0438\u043A\u043B \u2248 12 \u0441)
  mat3 Rb = rotY(t*0.52 + M.x*0.6) * rotX(t*0.37 + 0.6 - M.y*0.5) * rotZ(t*0.21);
  mat3 Rd = rotZ(sin(t*0.31)*0.12 + M.x*0.15) * rotX(t*0.85 + M.y*0.4);
  vec3 dn = Rd * vec3(0., 0., 1.);           // \u043D\u043E\u0440\u043C\u0430\u043B\u044C \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B
  float dR = 0.93, dTh = 0.035;               // \u0440\u0430\u0434\u0438\u0443\u0441 \u0438 \u043F\u043E\u043B\u0443\u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B

  vec3 P0 = ro + rd*hs.x, N0 = normalize(P0);
  float cosi = clamp(dot(N0, -rd), 0., 1.);
  float fres = pow(1. - cosi, 2.2);

  // \u043B\u0451\u0433\u043A\u043E\u0435 \u043F\u0440\u0435\u043B\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u043B\u0443\u0447\u0430 \u0432\u043D\u0443\u0442\u0440\u0438 \u0441\u0444\u0435\u0440\u044B
  vec3 rdi = normalize(refract(rd, N0, 1./1.18));
  vec2 hi = sph(P0 + rdi*0.002, rdi, 1.0);
  float L = hi.y;

  // \u043F\u0435\u0440\u0435\u0441\u0435\u0447\u0435\u043D\u0438\u0435 \u0441 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u043E\u0439
  float dd = dot(rdi, dn);
  float tp = -dot(P0, dn) / (abs(dd) > 1e-4 ? dd : 1e-4);
  vec3 pp = P0 + rdi*tp;
  float onDisc = (tp > 0. && tp < L && length(pp) < dR) ? 1. : 0.;
  float rimD = smoothstep(dR - 0.12, dR - 0.01, length(pp)) * onDisc;

  // \u043E\u0431\u044A\u0451\u043C\u043D\u044B\u0439 \u043F\u0440\u043E\u0445\u043E\u0434
  vec3 acc = vec3(0.); float a = 0.;
  const int STEPS = 40;
  float dt = L / float(STEPS);
  float sparkle = 0.;
  float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  for (int i = 0; i < STEPS; i++){
    float ti = (float(i) + jit) * dt;
    vec3 p = P0 + rdi*ti;
    vec3 pb = Rb * p;
    float sd = sdRound(pb, vec3(0.22, 0.22, 0.16), 0.36);
    float dens = smoothstep(0.16, -0.2, sd);
    if (dens > 0.001){
      // \u0446\u0432\u0435\u0442: \u0433\u043B\u0443\u0431\u043E\u043A\u0438\u0439 \u0443\u043B\u044C\u0442\u0440\u0430\u043C\u0430\u0440\u0438\u043D \u0432 \u0446\u0435\u043D\u0442\u0440\u0435, \u0431\u0438\u0440\u044E\u0437\u0430 \u0438 \u0444\u0438\u043E\u043B\u0435\u0442 \u043F\u043E \u043A\u0440\u0430\u044F\u043C
      float edge = smoothstep(-0.22, 0.14, sd);
      vec3 deep = vec3(0.0, 0.52, 0.72);
      vec3 cyan = vec3(0.16, 0.86, 0.93);
      vec3 vio  = vec3(0.45, 0.80, 1.00);
      float side = 0.5 + 0.5*sin(dot(pb, vec3(2.3, -1.7, 1.1)) + t*0.4);
      vec3 c = mix(deep, mix(cyan, vio, side*side*0.7), edge*0.9);
      // \u0437\u0430 \u043C\u0430\u0442\u043E\u0432\u043E\u0439 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u043E\u0439 \u2014 \u0441\u0432\u0435\u0442\u043B\u0435\u0435 \u0438 \u043C\u044F\u0433\u0447\u0435
      float behind = (onDisc > 0.5 && ti > tp) ? 1. : 0.;
      c = mix(c, vec3(0.93, 0.96, 0.98), behind*0.45);
      float da = dens * dt * (behind > 0.5 ? 5.0 : 8.0);
      acc += (1. - a) * c * da;
      a += (1. - a) * da;
    }
    // \u0438\u0441\u043A\u0440\u044B \u0432\u043D\u0443\u0442\u0440\u0438 (\u043F\u043E\u044F\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u0432\u043E\u043B\u043D\u0430\u043C\u0438)
    vec3 g = floor(p*22. + vec3(0.37, 0.71, 0.13));
    float hsh = hash(g);
    if (hsh > 0.992 && length(p) < 0.62){
      vec3 cp = (g + 0.5 + 0.3*vec3(hash(g+1.)-.5, hash(g+2.)-.5, hash(g+3.)-.5))/22.;
      float dpx = length(cross(cp - P0, rdi));
      float tw = 0.5 + 0.5*sin(t*3. + hsh*60.);
      float wave = smoothstep(0.55, 1., sin(t*0.52 - 0.8));
      sparkle += (1. - a) * smoothstep(0.012, 0.0, dpx) * tw * wave;
    }
  }

  vec3 col = acc; float A = a;

  // \u043C\u0430\u0442\u043E\u0432\u0430\u044F \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u0430: \u043C\u043E\u043B\u043E\u0447\u043D\u044B\u0439 \u0441\u043B\u043E\u0439 + \u044F\u0440\u043A\u0430\u044F \u043A\u0440\u043E\u043C\u043A\u0430, \u043F\u0440\u0438 \u0432\u0437\u0433\u043B\u044F\u0434\u0435 \u0441 \u0440\u0435\u0431\u0440\u0430 \u2014 \u0441\u0432\u0435\u0442\u043B\u0430\u044F \u043F\u043E\u043B\u043E\u0441\u0430
  if (onDisc > 0.5){
    float graz = clamp(dTh / max(abs(dd), 0.02), 0., 1.);
    float milk = 0.16 + graz*0.62;
    vec3 pc = mix(vec3(0.95, 0.97, 1.0), irid(dot(pp, vec3(0.8,0.4,0.2))*0.9 + t*0.05), 0.18);
    pc += rimD * 0.4;
    // \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u0430 \u043F\u0435\u0440\u0435\u0434 \u043E\u0431\u044A\u0451\u043C\u043E\u043C: \u043D\u0430\u043A\u0440\u044B\u0432\u0430\u0435\u043C \u0442\u043E, \u0447\u0442\u043E \u0437\u0430 \u043D\u0435\u0439
    col = mix(col, pc, milk * (1. - rimD*0.3));
    A = mix(A, 1., milk);
    // \u043A\u0440\u043E\u043C\u043A\u0430 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B \u0441 \u0440\u0430\u0434\u0443\u0433\u043E\u0439
    vec3 rc = mix(vec3(1.), irid(dot(pp, dn.yzx)*1.5 + t*0.1 + 0.6), 0.3);
    col = mix(col, rc, rimD*0.9);
    A = max(A, rimD*0.9);
  }

  // \u043C\u043E\u043B\u043E\u0447\u043D\u0430\u044F \u0442\u043E\u043B\u0449\u0430 \u0441\u0442\u0435\u043A\u043B\u0430 \u043F\u043E\u0437\u0430\u0434\u0438 \u043E\u0431\u044A\u0451\u043C\u0430
  float milkBg = 0.22 + 0.35*pow(1. - cosi, 1.5);
  col += (1. - A) * vec3(0.96, 0.975, 1.0) * milkBg;
  A += (1. - A) * milkBg;
  col += vec3(1.0, 0.97, 1.0) * sparkle * 1.2;
  A = max(A, clamp(sparkle, 0., 1.));

  // \u0441\u0442\u0435\u043A\u043B\u043E \u0441\u0444\u0435\u0440\u044B: \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0435\u0435 \u043A\u043E\u043B\u044C\u0446\u043E \u0442\u043E\u043B\u0449\u0438\u043D\u044B \u0441\u0442\u0435\u043D\u043A\u0438
  vec2 hs2 = sph(ro, rd, 0.955);
  float ring = 0.;
  if (hs2.x > 0.){
    vec3 N2 = normalize(ro + rd*hs2.x);
    ring = pow(1. - clamp(dot(N2, -rd), 0., 1.), 5.);
  }
  vec2 an = normalize(N0.xy + 1e-4);
  vec3 film = irid(fres*0.9 + an.x*0.18 + an.y*0.12 + 0.55 + t*0.03);
  vec3 film2 = irid(ring*1.2 - an.y*0.2 + an.x*0.1 + 0.15 - t*0.04);
  // \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \xAB\u043E\u043A\u043D\u0430\xBB \u0441\u0432\u0435\u0440\u0445\u0443-\u0441\u043B\u0435\u0432\u0430
  vec3 refl = reflect(rd, N0);
  float spec = smoothstep(0.55, 1.0, dot(refl, normalize(vec3(-0.5, 0.7, 0.5))));
  float spec2 = pow(max(dot(refl, normalize(vec3(0.6, -0.5, 0.6))), 0.), 12.);

  float shellA = clamp(0.02 + pow(1. - cosi, 1.7)*1.05, 0., 1.);
  vec3 shell = mix(vec3(0.98, 0.99, 1.0), film, 0.38 * smoothstep(0.35, 0.95, 1. - cosi));
  col = col * (1. - shellA) + shell * shellA;
  A = A + (1. - A) * shellA * 0.85;

  float ringA = clamp(ring*0.75, 0., 1.);
  vec3 ringC = mix(vec3(1.), film2, 0.4);
  col = mix(col, ringC, ringA*0.8);
  A = max(A, ringA*0.85);

  col += vec3(1.) * (spec*0.25 + spec2*0.35);
  A = clamp(A + spec*0.2 + spec2*0.25, 0., 1.);

  gl_FragColor = vec4(col * 1.0, A);
}`;
  function createSphere(canvas, { maxDpr = 2 } = {}) {
    let gl = null;
    try {
      gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
    } catch (e) {
      gl = null;
    }
    if (!gl) return null;
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VS);
    const fs = shader(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "T");
    const uM = gl.getUniformLocation(prog, "M");
    function resize() {
      const d = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.round(canvas.clientWidth * d);
      const h = Math.round(canvas.clientHeight * d);
      if (w && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }
    return {
      draw(time, mx = 0, my = 0) {
        resize();
        gl.uniform1f(uT, time);
        gl.uniform2f(uM, mx, my);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  // js/components/assistant.js
  function initAssistant() {
    var _a;
    const stage = $("[data-assistant]");
    if (!stage) return;
    (_a = $("[data-assistant-ask]", stage)) == null ? void 0 : _a.addEventListener("click", () => {
      var _a2;
      const root = $("[data-messenger]");
      if (root && !root.classList.contains("is-open")) (_a2 = $("[data-messenger-toggle]")) == null ? void 0 : _a2.click();
    });
    if (reducedMotion.matches) return;
    const sphereBox = $(".assistant__sphere", stage);
    const canvas = $("[data-assistant-sphere]", stage);
    const cards = $$(".assistant-card", stage).map((el2, i) => ({
      el: el2,
      depth: parseFloat(el2.dataset.depth || "1"),
      ph: i * 1.7,
      x: 0,
      y: 0
    }));
    let sphere = null;
    let visible = false;
    let running = false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !sphere && canvas) {
        sphere = createSphere(canvas, { maxDpr: 1.25 });
        if (sphere) sphereBox.classList.add("is-live");
      }
      if (visible && !running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }, { rootMargin: "100px 0px" }).observe(stage);
    stage.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width * 2 - 1;
      mouse.ty = (e.clientY - r.top) / r.height * 2 - 1;
    });
    stage.addEventListener("pointerleave", () => {
      mouse.tx = 0;
      mouse.ty = 0;
    });
    let last = performance.now();
    let clock = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      clock += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      if (sphere) sphere.draw(clock * 0.9, mouse.x * 0.5, -mouse.y * 0.5);
      const desk = isDesktop();
      cards.forEach((c) => {
        const fx = desk ? Math.sin(clock * 0.6 + c.ph) * 4 : 0;
        const fy = Math.sin(clock * 0.8 + c.ph * 1.3) * 6;
        const tx = fx + (desk ? mouse.x * 14 * c.depth : 0);
        const ty = fy + (desk ? mouse.y * 10 * c.depth : 0);
        c.x += (tx - c.x) * 0.12;
        c.y += (ty - c.y) * 0.12;
        c.el.style.translate = `${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`;
      });
      if (visible) requestAnimationFrame(frame);
      else running = false;
    }
  }

  // js/components/hero-video.js
  function initHeroVideo() {
    const video = $("[data-hero-video]");
    const toggle = $("[data-sound-toggle]");
    if (!video || !toggle) return;
    toggle.addEventListener("click", () => {
      video.muted = !video.muted;
      const on = !video.muted;
      toggle.classList.toggle("is-on", on);
      toggle.setAttribute("aria-label", on ? "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A" : "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A");
      if (on) video.play().catch(() => {
      });
    });
  }

  // js/components/generations.js
  function initGenerations() {
    const cards = $$("[data-gen-card]");
    if (!cards.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) target.play().catch(() => {
          });
          else target.pause();
        });
      },
      { threshold: 0.25 }
    );
    cards.forEach((card) => {
      const video = card.querySelector("video");
      if (!video) return;
      observer.observe(video);
      card.addEventListener("mouseenter", () => {
        video.currentTime = 0;
        video.play().catch(() => {
        });
      });
    });
  }

  // js/components/tabs.js
  function initTabs() {
    $$("[data-tabs]").forEach((root) => {
      const tabs = $$("[data-tab]", root);
      const panels = $$("[data-tab-panel]", root);
      const indicator = $(".tabs__indicator", root);
      const moveIndicator = (tab) => {
        if (!indicator || !tab) return;
        indicator.style.left = `${tab.offsetLeft}px`;
        indicator.style.width = `${tab.offsetWidth}px`;
      };
      const select = (name) => {
        tabs.forEach((tab) => {
          const active = tab.dataset.tab === name;
          tab.setAttribute("aria-selected", String(active));
          tab.tabIndex = active ? 0 : -1;
          if (active) moveIndicator(tab);
        });
        panels.forEach((panel) => {
          const active = panel.dataset.tabPanel === name;
          panel.hidden = !active;
          const list = panel.querySelector("[data-tab-animate]");
          if (list) {
            list.classList.remove("is-shown");
            if (active) requestAnimationFrame(() => requestAnimationFrame(() => list.classList.add("is-shown")));
          }
        });
      };
      tabs.forEach((tab) => tab.addEventListener("click", () => select(tab.dataset.tab)));
      root.addEventListener("keydown", (e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        select(next.dataset.tab);
      });
      $$("[data-tab-link]").forEach((link) => {
        link.addEventListener("click", () => select(link.dataset.tabLink));
      });
      $$("[data-tab-animate]", root).forEach((list) => {
        [...list.children].forEach((item, i) => item.style.setProperty("--tab-delay", `${i * 30}ms`));
      });
      const current = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
      const syncIndicator = () => moveIndicator(tabs.find((t) => t.getAttribute("aria-selected") === "true"));
      window.addEventListener("load", syncIndicator);
      window.addEventListener("resize", syncIndicator);
      moveIndicator(current);
    });
  }

  // js/components/counters.js
  var DURATION = 1600;
  function animate(el2) {
    const target = Number(el2.dataset.count);
    const suffix = el2.dataset.countSuffix || "";
    const start = performance.now();
    const step2 = (now) => {
      const k = Math.min(1, (now - start) / DURATION);
      const eased = 1 - (1 - k) ** 4;
      el2.textContent = `${Math.round(target * eased)}${suffix}`;
      if (k < 1) requestAnimationFrame(step2);
    };
    requestAnimationFrame(step2);
  }
  function initCounters() {
    const items = $$("[data-count]");
    if (!items.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          observer.unobserve(target);
          animate(target);
        });
      },
      { threshold: 0.6 }
    );
    items.forEach((el2) => observer.observe(el2));
  }

  // js/components/doctors-slider.js
  function initDoctorsSlider() {
    var _a, _b;
    const slider = $("[data-doctors-slider]");
    if (!slider) return;
    const cards = $$(".doctor-card", slider);
    const total = cards.length;
    let current = 0;
    const render = () => {
      cards.forEach((card, i) => {
        const slot = (i - current + total) % total;
        card.dataset.slot = slot <= 3 ? String(slot) : "hidden";
      });
    };
    (_a = $("[data-slider-next]", slider)) == null ? void 0 : _a.addEventListener("click", () => {
      current = (current + 1) % total;
      render();
    });
    (_b = $("[data-slider-prev]", slider)) == null ? void 0 : _b.addEventListener("click", () => {
      current = (current - 1 + total) % total;
      render();
    });
    slider.addEventListener("click", (e) => {
      if (!isDesktop() || e.target.closest("a")) return;
      const card = e.target.closest(".doctor-card");
      if (!card || card.dataset.slot === "0") return;
      current = cards.indexOf(card);
      render();
    });
    render();
  }

  // js/components/modal.js
  var lastFocused = null;
  function open(modal) {
    lastFocused = document.activeElement;
    modal.classList.add("is-open");
    document.body.classList.add("is-locked");
    const video = $("video", modal);
    if (video) {
      if (!video.src && video.dataset.src) video.src = video.dataset.src;
      video.currentTime = 0;
      video.muted = false;
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {
        });
      });
    }
    setTimeout(() => {
      var _a;
      return (_a = $("[data-modal-close]", modal)) == null ? void 0 : _a.focus({ preventScroll: true });
    }, 50);
  }
  function close(modal) {
    var _a, _b;
    modal.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    (_a = $("video", modal)) == null ? void 0 : _a.pause();
    (_b = lastFocused == null ? void 0 : lastFocused.focus) == null ? void 0 : _b.call(lastFocused, { preventScroll: true });
  }
  function initModals() {
    const modals = $$("[data-modal]");
    if (!modals.length) return;
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-modal-open]");
      if (!trigger) return;
      const modal = document.getElementById(trigger.dataset.modalOpen);
      if (!modal) return;
      e.preventDefault();
      open(modal);
    });
    document.addEventListener("keydown", (e) => {
      var _a, _b;
      const trigger = (_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, "[data-modal-open][role='button']");
      if (trigger && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        trigger.click();
      }
      if (e.key === "Escape") modals.filter((m) => m.classList.contains("is-open")).forEach(close);
    });
    modals.forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("[data-modal-close]")) close(modal);
      });
    });
  }

  // js/utils/phone-mask.js
  function formatPhone(value) {
    let digits = value.replace(/\D/g, "");
    if (digits.startsWith("8") || digits.startsWith("7")) digits = digits.slice(1);
    digits = digits.slice(0, 10);
    let out = "+7";
    if (digits.length) out += ` (${digits.slice(0, 3)}`;
    if (digits.length >= 3) out += `) ${digits.slice(3, 6)}`;
    if (digits.length >= 6) out += `-${digits.slice(6, 8)}`;
    if (digits.length >= 8) out += `-${digits.slice(8, 10)}`;
    return out;
  }
  function initPhoneMask(input) {
    input.addEventListener("input", () => {
      input.value = formatPhone(input.value);
    });
    input.addEventListener("focus", () => {
      if (!input.value) input.value = "+7 ";
    });
  }

  // js/validate/form-validation.js
  function validateBooking(form) {
    const errors = [];
    const name = form.elements.name;
    if (!name.value.trim()) errors.push({ field: name, message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0438\u043C\u044F" });
    const phone = form.elements.phone;
    if (phone.value.replace(/\D/g, "").length < 11) {
      errors.push({ field: phone, message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0442\u0435\u043B\u0435\u0444\u043E\u043D \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E" });
    }
    const agree = form.elements.agree;
    if (!agree.checked) errors.push({ field: agree, message: "\u041D\u0443\u0436\u043D\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435 \u043D\u0430 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0443 \u0434\u0430\u043D\u043D\u044B\u0445" });
    return errors;
  }

  // js/components/toast.js
  var timer;
  function showToast(html, duration = 3200) {
    const toast = $("[data-toast]");
    if (!toast) return;
    toast.innerHTML = html;
    toast.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("is-visible"), duration);
  }

  // js/components/booking-form.js
  async function sendBooking(form) {
    return Promise.resolve(new FormData(form));
  }
  function markErrors(form, errors) {
    form.querySelectorAll(".is-error").forEach((el2) => el2.classList.remove("is-error"));
    errors.forEach(({ field }) => {
      const box = field.closest(".form__control") || field.closest(".form__agree");
      box == null ? void 0 : box.classList.add("is-error");
    });
  }
  function initBookingForm() {
    $$("[data-booking-form]").forEach(initForm);
  }
  function initForm(form) {
    const phone = $("[data-phone-mask]", form);
    if (phone) initPhoneMask(phone);
    form.addEventListener("input", (e) => {
      var _a;
      (_a = e.target.closest(".form__control, .form__agree")) == null ? void 0 : _a.classList.remove("is-error");
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errors = validateBooking(form);
      markErrors(form, errors);
      if (errors.length) {
        showToast("\u0417\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 <b>\u0438\u043C\u044F</b>, <b>\u0442\u0435\u043B\u0435\u0444\u043E\u043D</b> \u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435");
        errors[0].field.focus();
        return;
      }
      try {
        await sendBooking(form);
        form.classList.add("is-sent");
        showToast(`\u0417\u0430\u044F\u0432\u043A\u0430 \u043F\u0440\u0438\u043D\u044F\u0442\u0430 \u2014 <b>${form.elements.name.value.trim()}</b>, \u043C\u044B \u043F\u0435\u0440\u0435\u0437\u0432\u043E\u043D\u0438\u043C`);
      } catch {
        showToast("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443. \u041F\u043E\u0437\u0432\u043E\u043D\u0438\u0442\u0435 \u043D\u0430\u043C: <b>8 800 987-66-56</b>");
      }
    });
  }

  // js/components/direction-prefill.js
  function initDirectionPrefill() {
    const select = $("[data-direction-select]");
    if (!select) return;
    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-direction]");
      if (!link) return;
      const option = [...select.options].find((o) => o.text === link.dataset.direction);
      if (option) select.value = option.value || option.text;
    });
  }

  // js/components/messenger.js
  function initMessenger() {
    var _a;
    const root = $("[data-messenger]");
    const toggle = $("[data-messenger-toggle]");
    if (!root || !toggle) return;
    const setOpen = (open2) => {
      root.classList.toggle("is-open", open2);
      toggle.setAttribute("aria-expanded", String(open2));
    };
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!root.classList.contains("is-open"));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("[data-messenger]")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    (_a = $("[data-voice-assistant]", root)) == null ? void 0 : _a.addEventListener("click", () => {
      showToast("\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0439 \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A \u0441\u043A\u043E\u0440\u043E \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u2014 \u043E\u043D \u043F\u043E\u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u044C\u0441\u044F \u043A \u0432\u0440\u0430\u0447\u0443 \u0438 \u043D\u0430\u0439\u0442\u0438 \u043D\u0443\u0436\u043D\u043E\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435", 4200);
    });
  }

  // js/components/ai-orb.js
  var REMIND_MIN = 12e4;
  var REMIND_MAX = 18e4;
  var FIRST_REMIND = 45e3;
  var rnd = (a, b) => a + Math.random() * (b - a);
  var spring = (x = 0) => ({ x, v: 0 });
  function step(s, target, k, c, dt) {
    s.v += ((target - s.x) * k - s.v * c) * dt;
    s.x += s.v * dt;
  }
  function initAiOrb() {
    const toggle = $("[data-messenger-toggle]");
    const root = $("[data-messenger]");
    const body = $("[data-ai-orb]", toggle || document);
    const hint = $("[data-ai-hint]", root || document);
    if (!toggle || !root || !body) return;
    let hoverT = 0, openT = 0, boost = 0, clock = 0;
    const mouse = { x: 0, y: 0, k: 0 };
    const px = spring(), py = spring(), rot = spring(), sc = spring(1), sq = spring(), op = spring(1);
    const hover = spring();
    toggle.addEventListener("pointerenter", () => {
      hoverT = 1;
      sc.v += 0.8;
    });
    toggle.addEventListener("pointerleave", () => {
      hoverT = 0;
    });
    toggle.addEventListener("pointerdown", () => {
      sq.v -= 2.2;
      sc.v -= 1;
    });
    toggle.addEventListener("pointerup", () => {
      sq.v += 2.4;
      rot.v += rnd(-60, 60);
    });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = toggle.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      mouse.k = d < 460 ? 1 - d / 460 : 0;
      mouse.x = d ? dx / d : 0;
      mouse.y = d ? dy / d : 0;
    }, { passive: true });
    new MutationObserver(() => {
      openT = root.classList.contains("is-open") ? 1 : 0;
      if (openT) {
        hideHint();
        sq.v += 2;
      }
    }).observe(root, { attributes: true, attributeFilter: ["class"] });
    let hintTimer = 0;
    function hideHint() {
      hint == null ? void 0 : hint.classList.remove("is-visible");
      clearTimeout(hintTimer);
    }
    function remind() {
      if (!openT && !document.hidden && !reducedMotion.matches) {
        py.v -= 140;
        sq.v += 3.5;
        rot.v += rnd(-60, 60);
        boost = 1;
        if (hint) {
          hint.classList.add("is-visible");
          clearTimeout(hintTimer);
          hintTimer = setTimeout(hideHint, 5e3);
        }
      }
      setTimeout(remind, rnd(REMIND_MIN, REMIND_MAX));
    }
    hint == null ? void 0 : hint.addEventListener("click", () => {
      hideHint();
      toggle.click();
    });
    if (reducedMotion.matches) return;
    const canvas = $("[data-ai-sphere]", body);
    const sphere = canvas ? createSphere(canvas) : null;
    let live = false;
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      if (!document.hidden) {
        const t = now / 1e3;
        step(hover, hoverT, 40, 12, dt);
        mouse.k *= Math.pow(0.75, dt);
        boost *= Math.pow(0.3, dt);
        clock += dt * (1 + boost * 3 + hover.x * 0.6);
        const h = hover.x, m = mouse.k, open2 = openT;
        const breath = Math.sin(t * 1.3) * 0.035;
        const sway = Math.sin(t * 0.45) * 3 + Math.sin(t * 0.83 + 1.3) * 1.5;
        const tx = mouse.x * m * 7 * (1 - open2);
        const ty = mouse.y * m * 7 * (1 - open2) + Math.sin(t * 0.9) * 1.5;
        const tr = sway * (1 + h * 0.6) + mouse.x * m * 4;
        const ts = (1 + breath + h * 0.07) * (1 - open2 * 0.3);
        step(px, tx, 60, 9, dt);
        step(py, ty, 60, 7, dt);
        step(rot, tr, 30, 6, dt);
        step(sc, ts, 160, 11, dt);
        step(sq, Math.sin(t * 1.3 + 1.2) * 0.02, 140, 6, dt);
        step(op, 1 - open2 * 0.55, 40, 12, dt);
        const sx = sc.x * (1 + sq.x), sy = sc.x * (1 - sq.x);
        body.style.transform = `translate(${px.x.toFixed(2)}px, ${py.x.toFixed(2)}px) rotate(${rot.x.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        body.style.opacity = op.x.toFixed(3);
        if (sphere) {
          sphere.draw(clock, mouse.x * m * 0.6, -mouse.y * m * 0.6);
          if (!live) {
            live = true;
            body.classList.add("is-live");
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(remind, FIRST_REMIND);
  }

  // js/components/cursor.js
  function initCursor() {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const cursor = $("[data-cursor]");
    const preview = $("[data-cursor-preview]");
    if (!cursor) return;
    const previewTargets = $$("[data-preview]");
    const images = previewTargets.map((el2) => {
      const img = new Image();
      img.src = el2.dataset.preview;
      img.alt = "";
      preview == null ? void 0 : preview.appendChild(img);
      return img;
    });
    let mouseX = -100;
    let mouseY = -100;
    let cursorX = -100;
    let cursorY = -100;
    let previewX = -100;
    let previewY = -100;
    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursor.classList.add("is-active");
    });
    document.addEventListener("mouseover", (e) => {
      const target = e.target;
      const play = target.closest("[data-cursor-play]");
      cursor.classList.toggle("is-play", Boolean(play));
      cursor.classList.toggle("is-hover", !play && Boolean(target.closest("a, button, label, summary, .gen-card")));
      const row = target.closest("[data-preview]");
      const index = previewTargets.indexOf(row);
      if (preview) {
        preview.classList.toggle("is-visible", index >= 0 && isDesktop());
        images.forEach((img, i) => img.classList.toggle("is-current", i === index));
      }
    });
    onFrame(() => {
      cursorX += (mouseX - cursorX) * 0.22;
      cursorY += (mouseY - cursorY) * 0.22;
      cursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
      if (preview) {
        previewX += (mouseX - previewX) * 0.1;
        previewY += (mouseY - previewY) * 0.1;
        preview.style.transform = `translate(${previewX + 24}px, ${previewY - 100}px)`;
      }
    });
  }

  // js/components/parallax.js
  var inView = (rect) => rect.bottom > 0 && rect.top < window.innerHeight;
  function initParallax() {
    if (reducedMotion.matches) return;
    const shifts = $$("[data-parallax]");
    const zooms = $$("[data-parallax-zoom]");
    const zoomOuts = $$("[data-parallax-zoom-out]");
    if (!shifts.length && !zooms.length && !zoomOuts.length) return;
    onFrame(() => {
      const vh = window.innerHeight;
      shifts.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (!inView(rect)) return;
        const k = (rect.top + rect.height / 2 - vh / 2) / vh;
        img.style.transform = `translateY(${-k * 100 * Number(img.dataset.parallax)}%)`;
      });
      zooms.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (!inView(rect)) return;
        const k = (rect.top + rect.height / 2 - vh / 2) / vh;
        img.style.transform = `scale(1.15) translateY(${-k * 7}%)`;
      });
      zoomOuts.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (!inView(rect)) return;
        const k = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        img.style.transform = `scale(${1.08 - k * 0.08})`;
      });
    });
  }

  // js/components/magnetic.js
  function initMagnetic() {
    $$("[data-magnetic]").forEach((el2) => {
      el2.addEventListener("mousemove", (e) => {
        if (!isDesktop()) return;
        const rect = el2.getBoundingClientRect();
        const dx = e.clientX - rect.left - rect.width / 2;
        const dy = e.clientY - rect.top - rect.height / 2;
        el2.style.transform = `translate(${dx * 0.18}px, ${dy * 0.18}px)`;
      });
      el2.addEventListener("mouseleave", () => {
        el2.style.transition = "transform .8s var(--ease)";
        el2.style.transform = "";
        setTimeout(() => {
          el2.style.transition = "";
        }, 800);
      });
    });
  }

  // js/utils/scroll.js
  function headerOffset() {
    return isDesktop() ? remToPx(11) : 70;
  }
  function scrollToElement(target) {
    const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
    window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }

  // js/components/smooth-scroll.js
  function initSmoothScroll() {
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href^='#']");
      if (!link || link.hasAttribute("data-modal-open")) return;
      const id = link.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      scrollToElement(target);
      history.replaceState(null, "", id);
    });
  }

  // js/components/contrast.js
  var KEY = "tri-pokoleniya:contrast";
  function read() {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  }
  function save(on) {
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch {
    }
  }
  function initContrast() {
    const root = document.documentElement;
    const toggles = $$("[data-contrast-toggle]");
    if (!toggles.length) return;
    root.classList.toggle("is-high-contrast", read());
    toggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        const on = root.classList.toggle("is-high-contrast");
        save(on);
        document.body.classList.remove("is-menu-open");
        showToast(on ? "\u0412\u0435\u0440\u0441\u0438\u044F \u0434\u043B\u044F \u0441\u043B\u0430\u0431\u043E\u0432\u0438\u0434\u044F\u0449\u0438\u0445 <b>\u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430</b>" : "\u041E\u0431\u044B\u0447\u043D\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F");
      });
    });
  }

  // js/components/interior-tour.js
  var VERT = "attribute vec2 p;varying vec2 s;void main(){s=p;gl_Position=vec4(p,0.,1.);}";
  var FRAG = `precision highp float;varying vec2 s;uniform sampler2D img;
uniform float yaw,pitch,tf,asp,tanH,tanV;
void main(){
  vec3 d=normalize(vec3(s.x*tf*asp,s.y*tf,1.));
  float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);
  float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
  vec2 uv=vec2(.5+(d.x/d.z)/(2.*tanH),.5-(d.y/d.z)/(2.*tanV));
  if(d.z<=0.||uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(.97,.97,.97,1.);return;}
  gl_FragColor=texture2D(img,uv);
}`;
  function initInteriorTour() {
    $$("[data-interior-tour]").forEach(setup);
  }
  function setup(root) {
    const img = $(".tour__img", root);
    const canvas = $(".tour__canvas", root);
    if (!img) return;
    const hint = $("[data-tour-hint]", root);
    const pins = $$("[data-tour-pin]", root).map((el2) => ({
      el: el2,
      u: parseFloat(el2.dataset.u),
      v: parseFloat(el2.dataset.v),
      btn: $(".tour-pin__dot", el2)
    }));
    let mode = null;
    let touched = false;
    let visible = false;
    const t0 = performance.now();
    const W2 = () => root.clientWidth;
    const H = () => root.clientHeight;
    const flat = {
      zoom: 1,
      tz: 1,
      x: 0,
      tx: 0,
      y: 0,
      ty: 0,
      size() {
        const a = (img.naturalWidth || 2) / (img.naturalHeight || 1);
        let bw = H() * a, bh = H();
        if (bw < W2() * 1.15) {
          bw = W2() * 1.15;
          bh = bw / a;
        }
        return [bw * this.zoom, bh * this.zoom];
      },
      clamp() {
        this.tz = Math.min(3, Math.max(1, this.tz));
        const a = (img.naturalWidth || 2) / (img.naturalHeight || 1);
        let bw = H() * a, bh = H();
        if (bw < W2() * 1.15) {
          bw = W2() * 1.15;
          bh = bw / a;
        }
        const dw = bw * this.tz, dh = bh * this.tz;
        this.tx = Math.min(0, Math.max(W2() - dw, this.tx));
        this.ty = Math.min(0, Math.max(H() - dh, this.ty));
      },
      center() {
        const [dw, dh] = this.size();
        this.x = this.tx = (W2() - dw) / 2;
        this.y = this.ty = (H() - dh) / 2;
        this.clamp();
      },
      drag(dx, dy, start) {
        this.tx = start.x + dx;
        this.ty = start.y + dy;
        this.clamp();
      },
      zoomBy(k) {
        const cx = W2() / 2, cy = H() / 2;
        const nz = Math.min(3, Math.max(1, this.tz * k));
        const r = nz / this.tz;
        this.tx = cx - (cx - this.tx) * r;
        this.ty = cy - (cy - this.ty) * r;
        this.tz = nz;
        this.clamp();
      },
      idle(now) {
        const [dw] = this.size();
        const range = W2() - dw;
        this.tx = range / 2 + Math.sin((now - t0) / 4200) * range * 0.35;
        this.clamp();
      },
      start() {
        return { x: this.tx, y: this.ty };
      },
      render() {
        this.zoom += (this.tz - this.zoom) * 0.12;
        this.x += (this.tx - this.x) * 0.12;
        this.y += (this.ty - this.y) * 0.12;
        const [dw, dh] = this.size();
        img.style.width = `${dw}px`;
        img.style.height = `${dh}px`;
        img.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
        return (u, v) => [(this.x + u * dw) / W2(), (this.y + v * dh) / H()];
      }
    };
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
        x /= l;
        y /= l;
        z /= l;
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
          const uu = 0.5 + x / z / (2 * tanH);
          const vv = 0.5 - y / z / (2 * tanV);
          if (uu < -1e-3 || uu > 1.001 || vv < -1e-3 || vv > 1.001) return false;
        }
        return true;
      },
      clamp() {
        this.tgt.fov = Math.min(this.fovMax, Math.max(FOV_MIN, this.tgt.fov));
        const s = { ...this.tgt };
        for (let i = 0; i < 60 && !this.fits(s); i++) {
          s.yaw *= 0.93;
          s.pitch *= 0.93;
        }
        this.tgt.yaw = s.yaw;
        this.tgt.pitch = s.pitch;
      },
      resize() {
        const r = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W2() * r);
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
      start() {
        return { yaw: this.tgt.yaw, pitch: this.tgt.pitch };
      },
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
      }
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
        ["yaw", "pitch", "tf", "asp", "tanH", "tanV"].forEach((n) => {
          uni[n] = gl.getUniformLocation(prog, n);
        });
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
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
    const ctrl = () => mode === "gl" ? glv : flat;
    const srcs = (img.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
    const bestSrc = srcs[srcs.length - 1] || img.currentSrc || img.src;
    function boot() {
      if (location.protocol === "file:" || !canvas) {
        whenLoaded(img, startFlat);
        return;
      }
      const source = new Image();
      source.crossOrigin = "anonymous";
      source.onload = () => tryWebGL(source) ? startGL() : startFlat();
      source.onerror = () => whenLoaded(img, startFlat);
      source.src = new URL(bestSrc, document.baseURI).href;
    }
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
    function frame(now) {
      if (!visible) return;
      if (mode) {
        if (!touched && !reducedMotion.matches) ctrl().idle(now);
        const project = ctrl().render();
        pins.forEach((p) => {
          const q = project(p.u, p.v);
          const show = q && q[0] > 0.03 && q[0] < 0.97 && q[1] > 0.06 && q[1] < 0.92;
          p.el.classList.toggle("is-out", !show);
          if (show) p.el.style.transform = `translate(${q[0] * W2()}px, ${q[1] * H()}px)`;
        });
      }
      requestAnimationFrame(frame);
    }
    function pinsReady() {
      const closeAll = (except) => pins.forEach((p) => {
        if (p === except) return;
        p.el.classList.remove("is-open");
        p.btn.setAttribute("aria-expanded", "false");
      });
      pins.forEach((p) => p.btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open2 = !p.el.classList.contains("is-open");
        closeAll(p);
        p.el.classList.toggle("is-open", open2);
        p.btn.setAttribute("aria-expanded", String(open2));
        stopIdle();
      }));
      root.addEventListener("click", (e) => {
        if (!e.target.closest("[data-tour-pin]")) closeAll();
      });
    }
    function stopIdle() {
      touched = true;
      hint == null ? void 0 : hint.classList.add("is-hidden");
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
        if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        if (Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        stopIdle();
        try {
          surface.setPointerCapture(e.pointerId);
        } catch {
        }
        root.classList.add("is-dragging");
      }
      e.preventDefault();
      ctrl().drag(dx, dy, drag.start);
    });
    const end = () => {
      drag = null;
      root.classList.remove("is-dragging");
    };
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
          if (p && p.catch) p.catch(() => {
          });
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

  // js/components/gallery.js
  function initGallery() {
    $$("[data-gallery]").forEach((root) => {
      var _a, _b;
      const modal = root.closest("[data-modal]");
      const slides = $$("[data-gallery-slide]", root);
      const thumbs = $$("[data-gallery-thumb]", root);
      const count = $("[data-gallery-count]", root);
      const title = $("[data-gallery-title]", root);
      const text = $("[data-gallery-text]", root);
      const total = slides.length;
      let index = 0;
      let loaded = false;
      const pad = (n) => String(n).padStart(2, "0");
      const load = () => {
        if (loaded) return;
        loaded = true;
        $$("img[data-src]", root).forEach((img) => {
          img.src = img.dataset.src;
        });
      };
      const show = (i) => {
        var _a2, _b2, _c;
        index = (i + total) % total;
        slides.forEach((s, k) => {
          s.classList.toggle("is-active", k === index);
          s.setAttribute("aria-hidden", String(k !== index));
        });
        thumbs.forEach((t, k) => t.classList.toggle("is-active", k === index));
        (_a2 = thumbs[index]) == null ? void 0 : _a2.scrollIntoView({ block: "nearest", inline: "nearest" });
        count.textContent = `${pad(index + 1)} / ${pad(total)}`;
        title.textContent = ((_b2 = thumbs[index]) == null ? void 0 : _b2.dataset.title) || "";
        text.textContent = ((_c = thumbs[index]) == null ? void 0 : _c.dataset.text) || "";
      };
      document.addEventListener("click", (e) => {
        if (modal && e.target.closest(`[data-modal-open="${modal.id}"]`)) {
          load();
          show(0);
        }
      });
      (_a = $("[data-gallery-prev]", root)) == null ? void 0 : _a.addEventListener("click", () => show(index - 1));
      (_b = $("[data-gallery-next]", root)) == null ? void 0 : _b.addEventListener("click", () => show(index + 1));
      thumbs.forEach((t, k) => t.addEventListener("click", () => show(k)));
      document.addEventListener("keydown", (e) => {
        if (!(modal == null ? void 0 : modal.classList.contains("is-open"))) return;
        if (e.key === "ArrowLeft") show(index - 1);
        if (e.key === "ArrowRight") show(index + 1);
      });
      const stage = $("[data-gallery-stage]", root);
      let sx = null;
      stage == null ? void 0 : stage.addEventListener("pointerdown", (e) => {
        sx = e.clientX;
      });
      stage == null ? void 0 : stage.addEventListener("pointerup", (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx;
        sx = null;
        if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
      });
    });
  }

  // js/components/cem-map.js
  var NS = "http://www.w3.org/2000/svg";
  var ARC = [[718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500]];
  var BUILDING = [[75, 66], [700, 66], [718, 84], ...ARC, [458, 640], [450, 665], [262, 705], [245, 698], [66, 100]];
  var CORES = [
    { poly: [[290, 66], [400, 66], [400, 282], [330, 300], [290, 300]], icon: "lift", pin: [345, 175] },
    { poly: [[240, 300], [330, 300], [300, 410], [240, 410]], icon: "wc", pin: [282, 356] }
  ];
  var TL = [[75, 66], [290, 66], [290, 300], [127, 300], [66, 100]];
  var LW = [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]];
  var MID_TR = [[400, 66], [700, 66], [718, 84], ...ARC, [320, 500], [300, 410], [330, 300], [400, 282]];
  var FLOORS = {
    "5": [
      { id: "rehab", label: "\u0420\u0435\u0430\u0431\u0438\u043B\u0438\u0442\u0430\u0446\u0438\u044F", poly: TL },
      { id: "play", label: "\u0414\u0435\u0442\u0441\u043A\u0430\u044F \u0437\u043E\u043D\u0430", poly: [[400, 66], [560, 66], [560, 170], [400, 170]] },
      { id: "onlog", label: "\xAB\u041E\u043D\u043B\u043E\u0433\xBB", poly: [[560, 66], [700, 66], [718, 84], [718, 170], [560, 170]] },
      { id: "vrt", label: "\u0412\u0420\u0422", poly: [[400, 170], [718, 170], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [400, 420], [330, 300], [400, 282]], pin: [540, 240] },
      { id: "tricho", label: "\u0422\u0440\u0438\u0445\u043E\u043B\u043E\u0433\u0438\u044F", poly: [[300, 410], [400, 420], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [340, 686], [300, 500]], pin: [380, 560] },
      { id: "para", label: "\u041F\u0430\u0440\u0430\u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0430", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [300, 500], [318, 600], [214, 600]], pin: [250, 480] },
      { id: "mrtoffice", label: "\u041E\u0444\u0438\u0441 \u041C\u0420\u0422-\u042D\u043A\u0441\u043F\u0435\u0440\u0442", poly: [[214, 600], [318, 600], [340, 686], [262, 705], [245, 698]] }
    ],
    "4": [
      { id: "ours", label: "\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F", poly: BUILDING, pin: [500, 330], ours: true }
    ],
    "3": [
      { id: "office3", label: "\u041E\u0444\u0438\u0441\u044B", poly: TL },
      { id: "dent", label: "\u0421\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u044F \xAB\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F\xBB", poly: MID_TR, pin: [540, 200] },
      { id: "kidsdent", label: "\u0414\u0435\u0442\u0441\u043A\u0430\u044F \u0441\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u044F", poly: LW, pin: [340, 590] }
    ],
    "2": [
      { id: "eye", label: "\u041E\u0444\u0442\u0430\u043B\u044C\u043C\u043E\u043B\u043E\u0433\u0438\u044F", poly: TL },
      { id: "office2", label: "\u041E\u0444\u0438\u0441\u044B", poly: [[400, 66], [480, 66], [480, 180], [400, 180]] },
      { id: "lifemed", label: "LifeMed", poly: [[480, 66], [700, 66], [718, 84], [718, 180], [480, 180]] },
      { id: "cosmo", label: "\u041A\u043E\u0441\u043C\u0435\u0442\u043E\u043B\u043E\u0433\u0438\u044F", poly: [[400, 180], [718, 180], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [428, 452], [360, 430], [330, 300], [400, 282]], pin: [530, 250] },
      { id: "psy", label: "\u041F\u0441\u0438\u0445\u043E\u0442\u0435\u0440\u0430\u043F\u0438\u044F", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [360, 430], [428, 452], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [340, 570] }
    ],
    "1": [
      { id: "invitro", label: "\u0418\u043D\u0432\u0438\u0442\u0440\u043E", poly: [[75, 66], [180, 66], [180, 235], [108, 235], [66, 100]] },
      { id: "optics", label: "\u041E\u043F\u0442\u0438\u043A\u0430", poly: [[180, 66], [290, 66], [290, 200], [180, 200]] },
      { id: "pharmacy", label: "\u0410\u043F\u0442\u0435\u043A\u0430", poly: [[400, 66], [555, 66], [555, 282], [400, 282]] },
      { id: "cafe", label: "\u041A\u0430\u0444\u0435", poly: [[555, 66], [700, 66], [718, 84], [718, 262], [700, 282], [640, 288], [585, 300], [555, 312]] },
      { id: "hall", label: "\u0425\u043E\u043B\u043B", poly: [[400, 282], [555, 282], [555, 312], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [320, 500], [300, 410], [330, 300]], pin: [390, 400] },
      { id: "mrt", label: "\u041C\u0420\u0422-\u042D\u043A\u0441\u043F\u0435\u0440\u0442", poly: LW, pin: [340, 590] }
    ],
    "-1": [
      { id: "service", label: "\u0421\u043B\u0443\u0436\u0435\u0431\u043D\u0430\u044F \u0437\u043E\u043D\u0430", poly: [[75, 66], [700, 66], [718, 84], [718, 262], [700, 282], [555, 282], [400, 282], [330, 300], [127, 300], [66, 100]], pin: [560, 160] },
      { id: "parking", label: "\u041F\u0430\u0440\u043A\u0438\u043D\u0433", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [330, 300], [400, 282], [555, 282], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [360, 520] }
    ]
  };
  var W = 700;
  var C = [392, 386];
  var ANG = -0.42;
  var TILT = 0.5;
  var S = W / 720;
  var TH = 12;
  function proj([x, y], dz = 0) {
    const dx = x - C[0];
    const dy = y - C[1];
    const c = Math.cos(ANG);
    const s = Math.sin(ANG);
    return [W / 2 + (dx * c - dy * s) * S, 300 + (dx * s + dy * c) * S * TILT - dz];
  }
  var pts = (poly, dz) => poly.map((p) => proj(p, dz).map((v) => v.toFixed(1)).join(",")).join(" ");
  var quad = (a, b, c, d) => [a, b, c, d].map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ");
  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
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
  function inside([x, y], poly) {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const pa = poly[a];
      const pb = poly[b];
      if (pa[1] > y !== pb[1] > y && x < (pb[0] - pa[0]) * (y - pa[1]) / (pb[1] - pa[1]) + pa[0]) c = !c;
    }
    return c;
  }
  function walls(poly, z0, z1, attrs, parent) {
    const faces = poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const a = proj(p, z1);
      const b = proj(q, z1);
      return { pts: quad(a, b, proj(q, z0), proj(p, z0)), depth: (a[1] + b[1]) / 2 };
    });
    faces.sort((m, n) => m.depth - n.depth).forEach((f) => el("polygon", { points: f.pts, ...attrs }, parent));
  }
  function pin(parent, at, z, { label, icon, big, id }) {
    const base = proj(at, z);
    const r = big ? 15 : icon ? 12 : 9;
    const h = big ? 38 : icon ? 30 : 24;
    const cy = base[1] - h;
    const g = el("g", { class: "cem-pin" + (big ? " cem-pin--ours" : "") + (icon ? " cem-pin--core" : ""), ...id ? { "data-place": id } : {} }, parent);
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
    if (label) el("text", { class: "cem-pin__label", x: base[0] + r + 7, y: cy + 5 }, g).textContent = label;
    return g;
  }
  function drawFloor(svg, id, places) {
    const ours = id === "4";
    const g = el("g", { class: "cem-floor" + (ours ? " cem-floor--ours" : ""), "data-floor": id }, svg);
    const slab = el("g", { class: "cem-layer", "data-depth": 0 }, g);
    const mid = el("g", { class: "cem-layer", "data-depth": 0.5 }, g);
    const top = el("g", { class: "cem-layer", "data-depth": 1 }, g);
    const rooms = /* @__PURE__ */ new Map();
    const pins = /* @__PURE__ */ new Map();
    const sh = proj([392, 430]);
    el("ellipse", { class: "cem-floor__shadow", cx: sh[0], cy: sh[1] + 30, rx: W * 0.36, ry: W * 0.11 }, slab);
    walls(BUILDING, 0, TH, { class: "cem-floor__side" }, slab);
    el("polygon", { class: "cem-floor__top", points: pts(BUILDING, TH) }, slab);
    let seed = 7 + Number(id.replace("-", "9"));
    const rnd2 = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let k = 0; k < 90; k++) {
      const p = [70 + rnd2() * 650, 66 + rnd2() * 640];
      if (inside(p, BUILDING) && !CORES.some((c) => inside(p, c.poly))) {
        const d = proj(p, TH);
        el("circle", { class: "cem-floor__dot", cx: d[0].toFixed(1), cy: d[1].toFixed(1), r: 1.4 }, slab);
      }
    }
    if (!ours) {
      places.forEach((p) => {
        rooms.set(p.id, el("polygon", { class: "cem-room", points: pts(p.poly, TH), "data-place": p.id }, slab));
      });
    }
    el("polygon", { class: "cem-floor__edge", points: pts(BUILDING, TH) }, slab);
    CORES.forEach((c) => {
      walls(c.poly, TH, TH + 26, { class: "cem-core__side" }, mid);
      el("polygon", { class: "cem-core__top", points: pts(c.poly, TH + 26) }, mid);
    });
    CORES.forEach((c) => pin(top, c.pin, TH + 26, { icon: c.icon }));
    places.forEach((p) => {
      pins.set(p.id, pin(top, p.pin || centroid(p.poly), TH, { label: p.label, big: p.ours, id: p.id }));
    });
    return { g, rooms, pins, layers: [slab, mid, top] };
  }
  function initCemMap() {
    const root = $("[data-cem-map]");
    const svg = $("[data-cem-svg]", root || document);
    if (!root || !svg) return;
    const title = $("[data-cem-floor-title]", root);
    const sub = $("[data-cem-floor-sub]", root);
    const rows = $$("[data-cem-floor]", root);
    svg.textContent = "";
    const floors = new Map(Object.entries(FLOORS).map(([id, places]) => [id, drawFloor(svg, id, places)]));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    svg.querySelectorAll(".cem-floor__top, .cem-core__top, .cem-pin__circle, .cem-pin__label, .cem-floor__side").forEach((n) => {
      const b = n.getBBox();
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.width);
      y1 = Math.max(y1, b.y + b.height);
    });
    svg.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(1)).join(" "));
    svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
    let current = null;
    function show(id) {
      var _a;
      current = floors.get(id) || floors.get("4");
      floors.forEach((f, key) => f.g.classList.toggle("is-current", key === id));
      const row = rows.find((r) => r.dataset.cemFloor === id);
      if (title) title.textContent = ((_a = $(".cem-acc__title", row)) == null ? void 0 : _a.textContent) || "";
      if (sub) sub.textContent = (row == null ? void 0 : row.dataset.cemSub) || "";
    }
    function open2(row) {
      rows.forEach((r) => {
        const isIt = r === row;
        r.classList.toggle("is-open", isIt);
        $(".cem-acc__head", r).setAttribute("aria-expanded", String(isIt));
      });
      show(row.dataset.cemFloor);
    }
    function hoverPlace(id, on) {
      var _a;
      floors.forEach((f) => {
        var _a2, _b;
        (_a2 = f.rooms.get(id)) == null ? void 0 : _a2.classList.toggle("is-hover", on);
        (_b = f.pins.get(id)) == null ? void 0 : _b.classList.toggle("is-hover", on);
      });
      (_a = $(`[data-cem-place="${id}"]`, root)) == null ? void 0 : _a.classList.toggle("is-hover", on);
    }
    rows.forEach((row) => {
      $(".cem-acc__head", row).addEventListener("click", () => {
        if (!row.classList.contains("is-open")) open2(row);
      });
    });
    $$("[data-cem-place]", root).forEach((li) => {
      li.addEventListener("mouseenter", () => hoverPlace(li.dataset.cemPlace, true));
      li.addEventListener("mouseleave", () => hoverPlace(li.dataset.cemPlace, false));
    });
    floors.forEach((f) => {
      f.rooms.forEach((r, id) => {
        r.addEventListener("mouseenter", () => hoverPlace(id, true));
        r.addEventListener("mouseleave", () => hoverPlace(id, false));
      });
    });
    open2(rows.find((r) => r.classList.contains("is-open")) || rows.find((r) => r.dataset.cemFloor === "4"));
    if (reducedMotion.matches || !window.matchMedia("(hover: hover)").matches) return;
    const stage = svg.parentElement;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;
    function tick2() {
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      current.layers.forEach((layer) => {
        const d = Number(layer.dataset.depth);
        layer.setAttribute("transform", `translate(${(cur.x * (4 + d * 14)).toFixed(2)} ${(cur.y * (2 + d * 9)).toFixed(2)})`);
      });
      raf = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 1e-3 ? requestAnimationFrame(tick2) : 0;
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick2);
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
  function initCemSlider() {
    const slider = $("[data-cem-slider]");
    const track = $("[data-cem-track]", slider || document);
    if (!slider || !track) return;
    const prev = $("[data-cem-prev]", slider);
    const next = $("[data-cem-next]", slider);
    const step2 = () => {
      const card = track.firstElementChild;
      return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : 300;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
    };
    prev == null ? void 0 : prev.addEventListener("click", () => track.scrollBy({ left: -step2() }));
    next == null ? void 0 : next.addEventListener("click", () => track.scrollBy({ left: step2() }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // js/components/optical-align.js
  var SELECTOR = "[data-optical]";
  var GAP = 0.5;
  var ctx = document.createElement("canvas").getContext("2d");
  function bearing(el2, char) {
    const cs = getComputedStyle(el2);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(char);
    return -m.actualBoundingBoxLeft;
  }
  function lines(title) {
    const split = $$(".split-line", title);
    return split.length ? split : [title];
  }
  function apply() {
    const on = desktopQuery.matches;
    $$(SELECTOR).forEach((title) => {
      lines(title).forEach((line) => {
        line.style.marginLeft = "";
        if (!on) return;
        const char = line.textContent.trim().charAt(0);
        if (!char) return;
        const shift = GAP - bearing(line, char);
        if (Math.abs(shift) > 0.3) line.style.marginLeft = `${shift.toFixed(2)}px`;
      });
    });
  }
  function initOpticalAlign() {
    var _a, _b;
    if (!$$(SELECTOR).length) return;
    const run = () => requestAnimationFrame(apply);
    ((_b = (_a = document.fonts) == null ? void 0 : _a.ready) != null ? _b : Promise.resolve()).then(run);
    desktopQuery.addEventListener("change", run);
    window.addEventListener("resize", run);
  }

  // js/script.js
  function initApp() {
    initViewport();
    initTypograph(document.body);
    initMobileMenu();
    initSideNav();
    initCemBadge();
    initHeaderSearch();
    initAssistant();
    initHeroVideo();
    initGenerations();
    initTabs();
    initCounters();
    initDoctorsSlider();
    initModals();
    initBookingForm();
    initDirectionPrefill();
    initMessenger();
    initAiOrb();
    initCursor();
    initParallax();
    initMagnetic();
    initSmoothScroll();
    initContrast();
    initCemMap();
    initCemSlider();
    initInteriorTour();
    initGallery();
    initOpticalAlign();
    initPageStart({ onReady: initReveal });
  }
  initApp();
})();
