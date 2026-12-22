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

  // js/components/ai-visor.js?v=ai-soft-v11-20261222
  function initAiVisor(scope = document) {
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
    const flexiblePaths = [outline, ...svg.querySelectorAll("[data-flex-highlight]")].filter(Boolean).map((element) => {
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
    let inView2 = true;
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
      shake.finished.catch(() => {
      }).then(() => {
        reacting = false;
      });
      const eyes = svg.querySelectorAll("[data-eye]");
      eyes.forEach((eye) => eye.classList.add("is-squint"));
      setTimeout(() => eyes.forEach((eye) => eye.classList.remove("is-squint")), 920);
    });
    function frame(now) {
      if (!running) return;
      const dt = previous ? Math.min((now - previous) / 1e3, 0.034) : 0;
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
        const pull2 = target[axis] * target.hover;
        gelVelocity[axis] += ((pull2 - gel[axis]) * 37 - gelVelocity[axis] * 5.7) * dt;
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
      const faceTurn = gaze.hasAttribute("data-face-turn") ? ` rotate(${(look.x * 4).toFixed(2)} 627 600)` : "";
      gaze.setAttribute("transform", `translate(${(look.x * 24).toFixed(2)} ${(look.y * 17).toFixed(2)})${faceTurn}`);
      request = requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduce.matches || !inView2 || document.hidden) return;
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
      inView2 = entry.isIntersecting;
      if (inView2) start();
      else stop();
    }, { rootMargin: "120px 0px" }).observe(svg);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    reduce.addEventListener("change", updateMotion);
    updateMotion();
  }

  // js/components/assistant.js?v=assistant-happy-v2-20261222
  function initAssistant() {
    const stage = $("[data-assistant]");
    if (!stage) return;
    initAsk(stage);
    initAiVisor(stage);
    if (reducedMotion.matches) return;
    const cards = $$("[data-assistant-parallax]", stage).map((el2, i) => ({
      el: el2,
      depth: parseFloat(el2.dataset.depth || "1"),
      ph: i * 1.7,
      x: 0,
      y: 0
    }));
    let visible = false;
    let running = false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !running) {
        running = true;
        last = performance.now();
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
  function openHelper() {
    var _a;
    const root = $("[data-messenger]");
    if (root && !root.classList.contains("is-open")) (_a = $("[data-messenger-toggle]")) == null ? void 0 : _a.click();
  }
  function initAsk(stage) {
    const form = $("[data-assistant-form]", stage);
    const input = $("[data-assistant-input]", stage);
    const mic = $("[data-assistant-mic]", stage);
    const submit = $(".assistant__submit", form);
    const tags = $$("[data-assistant-tag]", stage);
    if (!form || !input) return;
    const syncSubmit = () => submit == null ? void 0 : submit.classList.toggle("is-active", Boolean(input.value.trim()));
    syncSubmit();
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input.value.trim()) {
        input.focus();
        return;
      }
      openHelper();
    });
    tags.forEach((tag) => {
      tag.addEventListener("click", () => {
        tags.forEach((t) => t.classList.toggle("is-active", t === tag));
        input.value = tag.textContent.trim();
        syncSubmit();
        input.focus();
      });
    });
    input.addEventListener("input", () => {
      tags.forEach((t) => t.classList.remove("is-active"));
      syncSubmit();
    });
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null;
    mic == null ? void 0 : mic.addEventListener("click", () => {
      if (!Recognition) {
        input.focus();
        return;
      }
      if (rec) {
        rec.stop();
        return;
      }
      rec = new Recognition();
      rec.lang = "ru-RU";
      rec.interimResults = true;
      rec.onresult = (e) => {
        input.value = [...e.results].map((r) => r[0].transcript).join(" ");
        syncSubmit();
      };
      rec.onend = () => {
        mic.classList.remove("is-listening");
        rec = null;
        if (input.value.trim()) input.focus();
      };
      mic.classList.add("is-listening");
      try {
        rec.start();
      } catch {
        mic.classList.remove("is-listening");
        rec = null;
      }
    });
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

  // js/components/generations.js?v=gen-slider-v7-20261214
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
    const track = $("[data-gen-slider]");
    if (!track) return;
    const prev = $("[data-gen-prev]");
    const next = $("[data-gen-next]");
    const primaryCards = () => [...track.children].filter((card) => !card.classList.contains("generations__item--minor"));
    const currentIndex = () => {
      const cards2 = primaryCards();
      return cards2.reduce((nearest, card, index) => {
        const nearestDistance = Math.abs(cards2[nearest].offsetLeft - track.scrollLeft);
        const cardDistance = Math.abs(card.offsetLeft - track.scrollLeft);
        return cardDistance < nearestDistance ? index : nearest;
      }, 0);
    };
    const move = (direction) => {
      const cards2 = primaryCards();
      const index = currentIndex();
      if (direction < 0 && index === 1) {
        track.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const target = cards2[index + direction];
      if (target) track.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
    };
    const update = () => {
      const cards2 = primaryCards();
      const index = currentIndex();
      if (prev) prev.classList.toggle("is-hidden", index <= 0);
      if (next) next.disabled = index >= cards2.length - 1;
    };
    prev == null ? void 0 : prev.addEventListener("click", () => move(-1));
    next == null ? void 0 : next.addEventListener("click", () => move(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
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

  // js/components/ai-orb.js?v=ai-orb-icon-v2-20261221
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
    const gaze = $("[data-orb-gaze]", body);
    let hoverT = 0, openT = 0;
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
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      if (!document.hidden) {
        const t = now / 1e3;
        step(hover, hoverT, 40, 12, dt);
        mouse.k *= Math.pow(0.75, dt);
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
        const lookX = mouse.x * m * 30 * (1 - open2);
        const lookY = mouse.y * m * 22 * (1 - open2);
        const faceTurn = (gaze == null ? void 0 : gaze.hasAttribute("data-face-turn")) ? ` rotate(${(lookX * 0.13).toFixed(2)} 627 600)` : "";
        gaze == null ? void 0 : gaze.setAttribute("transform", `translate(${lookX.toFixed(2)} ${lookY.toFixed(2)})${faceTurn}`);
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

  // js/components/cem-map.js?v=cem-pill-v20-20261222
  var NS = "http://www.w3.org/2000/svg";
  var ARC = [[718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500]];
  var BUILDING = [[75, 66], [700, 66], [718, 84], ...ARC, [458, 640], [450, 665], [262, 705], [245, 698], [66, 100]];
  var TL = [[75, 66], [290, 66], [290, 300], [127, 300], [66, 100]];
  var LW = [[136, 330], [240, 330], [240, 410], [300, 410], [320, 500], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]];
  var MID_TR = [[400, 66], [700, 66], [718, 84], ...ARC, [320, 500], [300, 410], [330, 300], [400, 282]];
  var FLOOR_META = {
    "5": "\u0420\u0435\u0430\u0431\u0438\u043B\u0438\u0442\u0430\u0446\u0438\u044F, \u0412\u0420\u0422, \u0434\u0435\u0442\u0441\u043A\u0430\u044F \u0437\u043E\u043D\u0430",
    "4": "\xAB\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F\xBB",
    "3": "\u0421\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u044F",
    "2": "\u041E\u0444\u0442\u0430\u043B\u044C\u043C\u043E\u043B\u043E\u0433\u0438\u044F, \u043A\u043E\u0441\u043C\u0435\u0442\u043E\u043B\u043E\u0433\u0438\u044F",
    "1": "\u0410\u043D\u0430\u043B\u0438\u0437\u044B, \u041C\u0420\u0422, \u0430\u043F\u0442\u0435\u043A\u0430, \u043A\u0430\u0444\u0435",
    "-1": "\u041F\u0430\u0440\u043A\u0438\u043D\u0433"
  };
  var FLOOR_COLORS = {
    "5": "#924cf6",
    "4": "#0aabe6",
    "3": "#1abc71",
    "2": "#fb7341",
    "1": "#0fc3cc",
    "-1": "#586674"
  };
  var ROOM_NOTES = {
    rehab: "\u0424\u0438\u0437\u0438\u043E\u0442\u0435\u0440\u0430\u043F\u0438\u044F, \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0438 \u041B\u0424\u041A",
    play: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0434\u043B\u044F \u0438\u0433\u0440 \u0438 \u0437\u0430\u043D\u044F\u0442\u0438\u0439 \u0434\u0435\u0442\u0435\u0439",
    onlog: "\u041E\u0444\u0438\u0441 \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438 \xAB\u041E\u043D\u043B\u043E\u0433\xBB",
    vrt: "\u041B\u0435\u0447\u0435\u043D\u0438\u0435 \u0431\u0435\u0441\u043F\u043B\u043E\u0434\u0438\u044F \u0438 \u0440\u0435\u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0438\u0432\u043D\u043E\u0435 \u0437\u0434\u043E\u0440\u043E\u0432\u044C\u0435",
    tricho: "\u0414\u0438\u0430\u0433\u043D\u043E\u0441\u0442\u0438\u043A\u0430 \u0438 \u043B\u0435\u0447\u0435\u043D\u0438\u0435 \u0432\u043E\u043B\u043E\u0441 \u0438 \u043A\u043E\u0436\u0438 \u0433\u043E\u043B\u043E\u0432\u044B",
    para: "\u0421\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0435\u043D\u0438\u0435 \u043F\u0430\u0446\u0438\u0435\u043D\u0442\u043E\u0432 \u0438 \u043C\u044F\u0433\u043A\u0430\u044F \u0442\u0435\u0440\u0430\u043F\u0438\u044F",
    mrtoffice: "\u041A\u043E\u043D\u0441\u0443\u043B\u044C\u0442\u0430\u0446\u0438\u044F \u0438 \u0437\u0430\u043F\u0438\u0441\u044C \u043D\u0430 \u041C\u0420\u0422",
    ours: "\u0412\u0435\u0441\u044C \u044D\u0442\u0430\u0436 \u0441\u0435\u043C\u0435\u0439\u043D\u043E\u0439 \u043A\u043B\u0438\u043D\u0438\u043A\u0438 \xAB\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F\xBB",
    office3: "\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u043B\u0443\u0436\u0431\u044B \u0438 \u043E\u0444\u0438\u0441\u043D\u044B\u0435 \u043F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u044F",
    dent: "\u0412\u0437\u0440\u043E\u0441\u043B\u0430\u044F \u0441\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u044F \u043F\u043E\u043B\u043D\u043E\u0433\u043E \u0446\u0438\u043A\u043B\u0430",
    kidsdent: "\u0411\u0435\u0440\u0435\u0436\u043D\u043E\u0435 \u043B\u0435\u0447\u0435\u043D\u0438\u0435 \u0437\u0443\u0431\u043E\u0432 \u0434\u043B\u044F \u0434\u0435\u0442\u0435\u0439",
    eye: "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0437\u0440\u0435\u043D\u0438\u044F \u0438 \u043E\u0444\u0442\u0430\u043B\u044C\u043C\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C",
    office2: "\u041E\u0444\u0438\u0441\u043D\u044B\u0435 \u043F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u044F \u0431\u0438\u0437\u043D\u0435\u0441-\u0446\u0435\u043D\u0442\u0440\u0430",
    lifemed: "\u041F\u0440\u0435\u0432\u0435\u043D\u0442\u0438\u0432\u043D\u0430\u044F \u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0430 \u0438 \u0447\u0435\u043A-\u0430\u043F\u044B",
    cosmo: "\u042D\u0441\u0442\u0435\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0438 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043D\u0430\u044F \u043A\u043E\u0441\u043C\u0435\u0442\u043E\u043B\u043E\u0433\u0438\u044F",
    psy: "\u041F\u0441\u0438\u0445\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0438 \u043F\u0441\u0438\u0445\u043E\u0442\u0435\u0440\u0430\u043F\u0435\u0432\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C",
    invitro: "\u0417\u0430\u0431\u043E\u0440 \u043A\u0440\u043E\u0432\u0438 \u0438 \u043B\u0430\u0431\u043E\u0440\u0430\u0442\u043E\u0440\u043D\u044B\u0435 \u0430\u043D\u0430\u043B\u0438\u0437\u044B",
    optics: "\u041F\u043E\u0434\u0431\u043E\u0440 \u043E\u0447\u043A\u043E\u0432 \u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u044B\u0445 \u043B\u0438\u043D\u0437",
    pharmacy: "\u041B\u0435\u043A\u0430\u0440\u0441\u0442\u0432\u0430, \u0432\u0438\u0442\u0430\u043C\u0438\u043D\u044B \u0438 \u0443\u0445\u043E\u0434\u043E\u0432\u0430\u044F \u043A\u043E\u0441\u043C\u0435\u0442\u0438\u043A\u0430",
    cafe: "\u041A\u043E\u0444\u0435 \u0438 \u043B\u0451\u0433\u043A\u0438\u0435 \u043F\u0435\u0440\u0435\u043A\u0443\u0441\u044B \u0434\u043B\u044F \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B\u0435\u0439",
    hall: "\u0420\u0435\u0441\u0435\u043F\u0448\u0435\u043D, \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F \u0438 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u0432\u0435\u0449\u0435\u0439",
    mrt: "\u041C\u0420\u0422-\u0434\u0438\u0430\u0433\u043D\u043E\u0441\u0442\u0438\u043A\u0430 \u0438 \u0440\u0435\u043D\u0442\u0433\u0435\u043D\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0438\u0441\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u044F",
    service: "\u0422\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0438 \u0432\u0441\u043F\u043E\u043C\u043E\u0433\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u044F",
    parking: "\u041F\u043E\u0434\u0437\u0435\u043C\u043D\u0430\u044F \u043F\u0430\u0440\u043A\u043E\u0432\u043A\u0430 \u0434\u043B\u044F \u043F\u0430\u0446\u0438\u0435\u043D\u0442\u043E\u0432 \u0438 \u0433\u043E\u0441\u0442\u0435\u0439"
  };
  var FLOOR_LEVEL = { "5": 5, "4": 4, "3": 3, "2": 2, "1": 1, "-1": -1 };
  var LABEL_FS = 21;
  var LABEL_ICON = 23;
  var FLOORS = {
    "5": [
      { id: "rehab", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u0440\u0435\u0430\u0431\u0438\u043B\u0438\u0442\u0430\u0446\u0438\u0438", short: "\u0420\u0415\u0410\u0411\u0418\u041B\u0418\u0422\u0410\u0426\u0418\u042F", icon: "rehab", poly: TL },
      { id: "play", label: "\u0414\u0435\u0442\u0441\u043A\u0430\u044F \u0438\u0433\u0440\u043E\u0432\u0430\u044F \u0437\u043E\u043D\u0430", short: "\u0414\u0415\u0422\u0421\u041A\u0410\u042F", icon: "play", poly: [[400, 66], [560, 66], [560, 170], [400, 170]], pin: [482, 116] },
      { id: "onlog", label: "\u041E\u0444\u0438\u0441 \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438 \xAB\u041E\u043D\u043B\u043E\u0433\xBB", short: "\u041E\u041D\u041B\u041E\u0413", icon: "office", poly: [[560, 66], [700, 66], [718, 84], [718, 170], [560, 170]] },
      { id: "vrt", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u0412\u0420\u0422", short: "\u041A\u041B\u0418\u041D\u0418\u041A\u0410 \u0412\u0420\u0422", icon: "vrt", poly: [[400, 170], [718, 170], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [400, 420], [330, 300], [400, 282]], pin: [545, 245] },
      { id: "tricho", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u0442\u0440\u0438\u0445\u043E\u043B\u043E\u0433\u0438\u0438", short: "\u0422\u0420\u0418\u0425\u041E\u041B\u041E\u0413\u0418\u042F", icon: "tricho", poly: [[300, 410], [400, 420], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [340, 686], [300, 500]], pin: [388, 570] },
      { id: "para", label: "\u041A\u0430\u0431\u0438\u043D\u0435\u0442\u044B \u043F\u0430\u0440\u0430\u043C\u0435\u0434\u0438\u0446\u0438\u043D\u044B", short: "\u041F\u0410\u0420\u0410\u041C\u0415\u0414.", icon: "para", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [300, 500], [318, 600], [214, 600]], pin: [263, 450] },
      { id: "mrtoffice", label: "\u041E\u0444\u0438\u0441 \xAB\u041C\u0420\u0422-\u042D\u043A\u0441\u043F\u0435\u0440\u0442\xBB", short: "\u041E\u0424\u0418\u0421", icon: "mrt", poly: [[214, 600], [318, 600], [340, 686], [262, 705], [245, 698]], pin: [272, 642] }
    ],
    "4": [
      { id: "ours", label: "\u041C\u043D\u043E\u0433\u043E\u043F\u0440\u043E\u0444\u0438\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u043C\u0435\u0439\u043D\u0430\u044F \u043A\u043B\u0438\u043D\u0438\u043A\u0430 \xAB\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F\xBB \u2014 \u0432\u0435\u0441\u044C \u044D\u0442\u0430\u0436", short: "\u0422\u0420\u0418 \u041F\u041E\u041A\u041E\u041B\u0415\u041D\u0418\u042F", icon: "ours", textPos: [625, 525], poly: BUILDING, pill: true }
    ],
    "3": [
      { id: "office3", label: "\u0423\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0449\u0430\u044F \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u044F \u0438 \u043E\u0444\u0438\u0441\u044B", short: "\u041E\u0424\u0418\u0421\u042B", icon: "office", poly: TL },
      { id: "dent", label: "\u0421\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u044F \xAB\u0422\u0440\u0438 \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F\xBB", short: "\u0421\u0422\u041E\u041C\u0410\u0422\u041E\u041B\u041E\u0413\u0418\u042F\n\xAB\u0422\u0420\u0418 \u041F\u041E\u041A\u041E\u041B\u0415\u041D\u0418\u042F\xBB", icon: "dent", poly: MID_TR, pin: [505, 225] },
      { id: "kidsdent", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u0434\u0435\u0442\u0441\u043A\u043E\u0439 \u0441\u0442\u043E\u043C\u0430\u0442\u043E\u043B\u043E\u0433\u0438\u0438", short: "\u0414\u0415\u0422\u0421\u041A\u0410\u042F\n\u0421\u0422\u041E\u041C\u0410\u0422\u041E\u041B\u041E\u0413\u0418\u042F", icon: "kidsdent", poly: LW, pin: [335, 575] }
    ],
    "2": [
      { id: "eye", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u043E\u0444\u0442\u0430\u043B\u044C\u043C\u043E\u043B\u043E\u0433\u0438\u0438 \xAB\u0417\u0440\u0435\u043D\u0438\u0435\xBB", short: "\u041E\u0424\u0422\u0410\u041B\u042C\u041C\u041E\u041B\u041E\u0413\u0418\u042F", icon: "eye", poly: TL },
      { id: "office2", label: "\u041E\u0444\u0438\u0441\u044B", short: "\u041E\u0424\u0418\u0421\u042B", icon: "office", poly: [[400, 66], [480, 66], [480, 180], [400, 180]], pin: [440, 124] },
      { id: "lifemed", label: "LifeMed \u2014 \u043F\u0440\u0435\u0432\u0435\u043D\u0442\u0438\u0432\u043D\u0430\u044F \u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0430", short: "LIFEMED", icon: "life", poly: [[480, 66], [700, 66], [718, 84], [718, 180], [480, 180]] },
      { id: "cosmo", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u043A\u043E\u0441\u043C\u0435\u0442\u043E\u043B\u043E\u0433\u0438\u0438", short: "\u041A\u041E\u0421\u041C\u0415\u0422\u041E\u041B\u041E\u0413\u0418\u042F", icon: "cosmo", poly: [[400, 180], [718, 180], [718, 262], [700, 282], [640, 288], [585, 300], [535, 322], [495, 355], [462, 395], [440, 430], [428, 452], [360, 430], [330, 300], [400, 282]], pin: [540, 250] },
      { id: "psy", label: "\u041A\u043B\u0438\u043D\u0438\u043A\u0430 \u043F\u0441\u0438\u0445\u043E\u0442\u0435\u0440\u0430\u043F\u0438\u0438 \xAB\u0414\u0438\u043D\u0430\u0441\u0442\u0438\u044F\xBB", short: "\u041F\u0421\u0418\u0425\u041E\u0422\u0415\u0420\u0410\u041F\u0418\u042F", icon: "psy", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [360, 430], [428, 452], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [335, 565] }
    ],
    "1": [
      { id: "invitro", label: "\u041F\u0443\u043D\u043A\u0442 \u0437\u0430\u0431\u043E\u0440\u0430 \u0430\u043D\u0430\u043B\u0438\u0437\u043E\u0432 \xAB\u0418\u043D\u0432\u0438\u0442\u0440\u043E\xBB", short: "\u0418\u041D\u0412\u0418\u0422\u0420\u041E", icon: "invitro", textPos: [162.8, 245.55], poly: [[75, 66], [180, 66], [180, 235], [108, 235], [66, 100]] },
      { id: "optics", label: "\u0421\u0430\u043B\u043E\u043D \u043E\u043F\u0442\u0438\u043A\u0438 \xAB\u0417\u0440\u0435\u043D\u0438\u0435\xBB", short: "\u041E\u041F\u0422\u0418\u041A\u0410", icon: "optics", textPos: [312.55, 205.55], poly: [[180, 66], [290, 66], [290, 200], [180, 200]] },
      { id: "pharmacy", label: "\u0410\u043F\u0442\u0435\u043A\u0430 \xAB\u0424\u0430\u0440\u043C\u0441\u0435\u0440\u0432\u0438\u0441\xBB", short: "\u0410\u041F\u0422\u0415\u041A\u0410", icon: "pharmacy", textPos: [678.8, 165.7], poly: [[400, 66], [555, 66], [555, 282], [400, 282]] },
      { id: "cafe", label: "\u041A\u0430\u0444\u0435 \u0434\u043B\u044F \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B\u0435\u0439", short: "\u041A\u0410\u0424\u0415", icon: "cafe", textPos: [908.8, 120.7], poly: [[555, 66], [700, 66], [718, 84], [718, 262], [700, 282], [640, 288], [585, 300], [555, 312]] },
      { id: "hall", label: "\u0425\u043E\u043B\u043B, \u0440\u0435\u0441\u0435\u043F\u0448\u0435\u043D \u0438 \u0433\u0430\u0440\u0434\u0435\u0440\u043E\u0431", short: "\u0413\u0410\u0420\u0414\u0415\u0420\u041E\u0411", icon: "hall", muted: true, corridor: true, textPos: [667.45, 363.5], poly: [[400, 282], [555, 282]] },
      { id: "mrt", label: "\u0426\u0435\u043D\u0442\u0440 \u0440\u0435\u043D\u0442\u0433\u0435\u043D\u043E\u043B\u043E\u0433\u0438\u0438 \xAB\u041C\u0420\u0422-\u042D\u043A\u0441\u043F\u0435\u0440\u0442\xBB", short: "\u041C\u0420\u0422-\n\u042D\u041A\u0421\u041F\u0420\u0415\u0421\u0421", icon: "mrt", textPos: [666.35, 549.7], poly: LW }
    ],
    "-1": [
      { id: "service", label: "\u0421\u043B\u0443\u0436\u0435\u0431\u043D\u044B\u0435 \u043F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u044F", short: "\u0421\u041B\u0423\u0416\u0415\u0411\u041D\u0410\u042F\n\u0417\u041E\u041D\u0410", icon: "service", muted: true, poly: [[75, 66], [700, 66], [718, 84], [718, 262], [700, 282], [555, 282], [400, 282], [330, 300], [127, 300], [66, 100]], pin: [555, 165] },
      { id: "parking", label: "\u041F\u043E\u0434\u0437\u0435\u043C\u043D\u044B\u0439 \u043F\u0430\u0440\u043A\u0438\u043D\u0433", short: "\u041F\u0410\u0420\u041A\u0418\u041D\u0413", icon: "parking", poly: [[136, 330], [240, 330], [240, 410], [300, 410], [330, 300], [400, 282], [555, 282], [535, 322], [495, 355], [462, 395], [440, 430], [425, 465], [412, 500], [458, 640], [450, 665], [262, 705], [245, 698]], pin: [350, 520] }
    ]
  };
  var ICONS = {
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
  var W = 700;
  var C = [392, 386];
  var ANG = -0.42;
  var TILT = 0.5;
  var S = W / 720;
  var MAP_MX = [1.5885573107, -0.2231790874, 180.09194405];
  var MAP_MY = [0.0635310806, 1.7845150606, -193.45545971];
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
    for (const key in attrs) if (attrs[key] !== void 0) node.setAttribute(key, attrs[key]);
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
      const a = [cur[0] + v1[0] / l1 * r1, cur[1] + v1[1] / l1 * r1];
      const b = [cur[0] + v2[0] / l2 * r2, cur[1] + v2[1] / l2 * r2];
      if (i === 0) d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
      else d += `L${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
      d += `Q${cur[0].toFixed(1)} ${cur[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    return `${d}Z`;
  }
  function drawIcon(parent, name, cx, cy, size, color) {
    if (name === "wc") {
      const g2 = el("g", {
        class: "cem-room-icon",
        transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${(size / 24).toFixed(3)}) translate(-12 -12)`,
        fill: color
      }, parent);
      el("circle", { cx: 6.5, cy: 4.9, r: 2.65 }, g2);
      el("path", { d: roundedPath([[6.5, 9.7], [10.9, 20.4], [2.1, 20.4]], 0.85) }, g2);
      el("circle", { cx: 17.5, cy: 4.9, r: 2.65 }, g2);
      el("path", { d: roundedPath([[13.1, 10.4], [21.9, 10.4], [17.5, 20.4]], 0.85) }, g2);
      return g2;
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
  var PDF_ROOMS = {
    invitro: "M41.3 218.5C39.34 206.57 47.19 195.23 59.08 192.81L190.86 166.0L270.99 288.64C275.74 295.73 271.65 305.47 263.13 307.21L175.86 325.0L50.21 232.99C45.45 229.51 42.25 224.31 41.3 218.5Z",
    optics: "M191.0 165.77L350.91 133.0L422.0 242.23L262.09 275.0L191.0 165.77Z",
    pharmacy: "M511.0 100.33L736.37 54.0L851.0 230.67L625.63 277.0L511.0 100.33Z",
    cafe: "M736.0 54.46L933.6 14.21C942.51 12.39 951.73 12.63 960.53 14.9C974.97 18.63 987.48 27.61 995.61 40.07L1067.68 150.51C1073.68 159.72 1073.41 171.66 1066.99 180.58C1063.77 185.05 1059.25 188.41 1054.04 190.22L866.73 255.0L736.0 54.46Z",
    mrt: "M267.0 393.98L417.63 363.0L460.76 429.51L547.87 411.59L617.99 472.5C622.2 476.21 627.89 477.72 633.37 476.59L758.21 450.92L892.24 546.6C896.71 549.8 899.54 554.83 899.95 560.32C900.57 568.67 895.53 576.41 887.65 579.19L658.86 659.81C652.4 662.08 645.59 663.16 638.75 662.98C626.98 662.68 615.61 658.68 606.22 651.56L267.0 393.98Z"
  };
  var PDF_CORES = [
    "M351.0 133.74L510.6 101.0L625.0 276.93L533.06 313.16L475.36 325.0L351.0 133.74Z",
    "M418.08 363.39C410.79 352.11 417.07 336.98 430.16 334.31L533.33 313.0L548.0 412.06L461.11 430.0L418.08 363.39Z"
  ];
  function drawRoomLabel(parent, room, persp = false) {
    const lines2 = room.short.split("\n");
    const fs = LABEL_FS;
    const iconSize = LABEL_ICON;
    const showIcon = !room.noIcon && Boolean(room.icon);
    const gap = 6;
    const lh = persp ? fs * 1.04 : fs * 1.1;
    const color = room.muted ? room.corridor ? "#949494" : "#6c7682" : "#ffffff";
    const [cx, cy] = room.textPos || room.anchorScreen;
    const box = el("g", { class: "cem-label-box" }, parent);
    const blockH = (showIcon ? iconSize + gap : 0) + lines2.length * lh;
    room.blockH = blockH;
    const top = cy - blockH / 2;
    if (showIcon) drawIcon(box, room.icon, cx, top + iconSize / 2, iconSize, color);
    let textParent = box;
    if (persp) {
      const a = 0.93, b = -0.37, c = 0.14, d = 0.86;
      const tx = (cx - (a * cx + c * cy)).toFixed(2);
      const ty = (cy - (b * cx + d * cy)).toFixed(2);
      textParent = el("g", { class: "cem-label-persp", transform: `matrix(${a} ${b} ${c} ${d} ${tx} ${ty})` }, box);
    }
    const textEls = lines2.map((line, i) => {
      const textCy = top + (showIcon ? iconSize + gap : 0) + lh * i + lh / 2;
      return el("text", {
        class: "cem-room-label" + (room.muted ? " cem-room-label--muted" : ""),
        x: cx.toFixed(1),
        y: textCy.toFixed(1),
        "text-anchor": persp && lines2.length > 1 ? "start" : "middle",
        "dominant-baseline": "central",
        fill: color
      }, textParent);
    });
    textEls.forEach((t, i) => {
      t.textContent = lines2[i];
    });
    if (persp && textEls.length > 1) {
      const maxW = Math.max(...textEls.map((t) => t.getComputedTextLength() || 0));
      if (maxW > 0) textEls.forEach((t) => t.setAttribute("x", (cx - maxW / 2).toFixed(1)));
    }
    return box;
  }
  function samplePathPoints(pathEl, count = 96) {
    const len = pathEl.getTotalLength();
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = pathEl.getPointAtLength(len * i / count);
      out.push([p.x, p.y]);
    }
    return out;
  }
  var EXTRUDE_H = 15;
  function signedArea(pts) {
    let a = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    }
    return a;
  }
  function buildSideD(pts, baseArea, h) {
    let d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
    if (h < 0.05) return d;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      let quad = [a, b, [b[0], b[1] - h], [a[0], a[1] - h]];
      if (signedArea(quad) > 0 !== baseArea > 0) quad = quad.reverse();
      d += "M" + quad.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
    }
    return d;
  }
  function raisedTopD(pts, h) {
    return "M" + pts.map((p) => `${p[0].toFixed(1)} ${(p[1] - h).toFixed(1)}`).join("L") + "Z";
  }
  var PILL_LOGO = "assets/images/common/logo.svg";
  function drawClinicPill(parent, floorColor) {
    const [ax, ay] = proj([408, 408]);
    const logoH = 42, logoW = logoH * (203 / 38);
    const w = logoW + 44, h = 78, gap = 88;
    const x = ax - 12, y = ay - gap - h;
    const pill = el("g", { class: "cem-pill", "pointer-events": "none" }, parent);
    const defs = el("defs", {}, pill);
    const filter = el("filter", { id: "cem-pill-shadow", x: "-40%", y: "-60%", width: "180%", height: "240%" }, defs);
    el("feDropShadow", { dx: 0, dy: 8, stdDeviation: 10, "flood-color": "#14323c", "flood-opacity": ".16" }, filter);
    el("line", {
      x1: ax.toFixed(1),
      y1: (y + h + 16).toFixed(1),
      x2: ax.toFixed(1),
      y2: (ay - 6).toFixed(1),
      stroke: "#eaf6fc",
      "stroke-width": 2
    }, pill);
    el("ellipse", { cx: ax.toFixed(1), cy: ay.toFixed(1), rx: 26, ry: 10, fill: "#bfe6f7", opacity: ".85" }, pill);
    el("circle", { cx: ax.toFixed(1), cy: ay.toFixed(1), r: 5, fill: "#ffffff" }, pill);
    el("rect", {
      x: x.toFixed(1),
      y: y.toFixed(1),
      width: w,
      height: h,
      rx: 16,
      fill: "#ffffff",
      filter: "url(#cem-pill-shadow)"
    }, pill);
    el("image", {
      href: PILL_LOGO,
      x: (x + 22).toFixed(1),
      y: (y + (h - logoH) / 2).toFixed(1),
      width: logoW.toFixed(1),
      height: logoH
    }, pill);
    return pill;
  }
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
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
    const nx = Math.max(4, Math.ceil(hw * 2 / 7));
    const ny = Math.max(3, Math.ceil(hh * 2 / 7));
    for (let i = 0; i <= nx; i++) {
      const x = cx - hw + 2 * hw * i / nx;
      pts.push([x, cy - hh], [x, cy + hh]);
    }
    for (let i = 0; i <= ny; i++) {
      const y = cy - hh + 2 * hh * i / ny;
      pts.push([cx - hw, y], [cx + hw, y]);
    }
    return pts;
  }
  function findLabelSpot(poly, slabPoly, coresPoly, w, blockH, pref) {
    const hw = w / 2 + 2;
    const hh = blockH / 2 + 1;
    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const samplesCache = /* @__PURE__ */ new Map();
    const grid = [[pref[0], pref[1]]];
    for (let x = x0; x <= x1; x += 7) for (let y = y0; y <= y1; y += 7) grid.push([x, y]);
    for (const margin of [12, 9, 6]) {
      let best = null;
      for (const [cx, cy] of grid) {
        const samples = boxSamples(cx, cy, hw, hh);
        let minClear = Infinity;
        let ok = true;
        for (const [px, py] of samples) {
          if (!pointInPoly(px, py, poly)) {
            ok = false;
            break;
          }
          const dRoom = minDistToEdges(px, py, poly);
          if (dRoom < margin) {
            ok = false;
            break;
          }
          minClear = Math.min(minClear, dRoom);
          if (!pointInPoly(px, py, slabPoly) || minDistToEdges(px, py, slabPoly) < 16) {
            ok = false;
            break;
          }
          for (const core of coresPoly) {
            if (pointInPoly(px, py, core) || minDistToEdges(px, py, core) < 10) {
              ok = false;
              break;
            }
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
            if (!pointInPoly(px, py, poly) || minDistToEdges(px, py, poly) < margin) {
              ok = false;
              break;
            }
            minClear = Math.min(minClear, minDistToEdges(px, py, poly));
            if (minDistToEdges(px, py, slabPoly) < 16 || coresPoly.some((c) => pointInPoly(px, py, c) || minDistToEdges(px, py, c) < 10)) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
          const score = minClear * 2 - Math.hypot(cx - pref[0], cy - pref[1]) * 0.18;
          if (score > best.score) best = { x: cx, y: cy, score };
        }
        return [best.x, best.y];
      }
    }
    let bestMin = -Infinity, bestPos = null;
    for (const [cx, cy] of grid) {
      let mc = Infinity;
      for (const [px, py] of boxSamples(cx, cy, hw, hh)) {
        const c = pointInPoly(px, py, poly) ? Math.min(minDistToEdges(px, py, poly), minDistToEdges(px, py, slabPoly) - 10) : -minDistToEdges(px, py, poly);
        if (c < mc) mc = c;
        if (coresPoly.some((core) => pointInPoly(px, py, core))) {
          mc = -1e3;
          break;
        }
      }
      if (mc > bestMin) {
        bestMin = mc;
        bestPos = [cx, cy];
      }
    }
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
    const plates = [0.7, 1].map(() => el("path", {
      class: "cem-stack-plate",
      d: slabD,
      fill: "#ffffff",
      stroke: color,
      "stroke-width": 1.4,
      "stroke-linejoin": "round"
    }, g));
    el("path", { class: "cem-slab-fill", d: slabD, fill: "#ffffff" }, g);
    const roomsLayer = el("g", { class: "cem-rooms" }, g);
    const placeNodes = /* @__PURE__ */ new Map();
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
      {
        const bb = path.getBBox();
        const k = 0.9;
        const cx2 = bb.x + bb.width / 2, cy2 = bb.y + bb.height / 2;
        cg.setAttribute("transform", `translate(${cx2.toFixed(2)} ${cy2.toFixed(2)}) scale(${k}) translate(${(-cx2).toFixed(2)} ${(-cy2).toFixed(2)})`);
      }
      const [cx, cy] = centroid(samplePathPoints(path, 120));
      drawIcon(cg, kind, cx, cy, 30, "#8d979e");
      cores.push(path);
      coreGroups.push({ g: cg, kind });
    });
    el("path", {
      class: "cem-slab-rim",
      d: slabD,
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 16,
      "stroke-linejoin": "round"
    }, g);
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
  function initCemMap() {
    var _a;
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
    if ((_a = document.fonts) == null ? void 0 : _a.ready) document.fonts.ready.then(() => relayoutLabels());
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
    const extrudeCache = /* @__PURE__ */ new Map();
    function applyExtrudeHeight(entry, h) {
      entry.h = h;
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
      const step2 = (now) => {
        if (start < 0) start = now;
        const t = Math.max(0, Math.min(1, (now - start) / dur));
        const ease = 1 - Math.pow(1 - t, 3);
        applyExtrudeHeight(entry, from + (targetH - from) * ease);
        if (t < 1) entry.raf = requestAnimationFrame(step2);
        else entry.raf = 0;
      };
      entry.raf = requestAnimationFrame(step2);
    }
    function syncExtrusions() {
      floors.forEach((floor, floorId) => {
        floor.placeNodes.forEach((node) => {
          const target = node.classList.contains("is-hover") ? EXTRUDE_H : 0;
          if (target > 0) {
            const entry = extrudeCache.get(node);
            if (entry && entry.clone.parentNode === floor.g) floor.g.appendChild(entry.clone);
          }
          animateExtrude(node, target);
        });
        if (floorId === "4" || floorId === "-1") {
          floor.coreGroups.forEach(({ g }) => floor.g.appendChild(g));
        }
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
      floor.coreGroups.forEach(({ g, kind }) => {
        const titleText = kind === "lift" ? "\u041B\u0438\u0444\u0442" : "\u0422\u0443\u0430\u043B\u0435\u0442";
        const subText = kind === "lift" ? "\u041F\u0430\u0441\u0441\u0430\u0436\u0438\u0440\u0441\u043A\u0438\u0439 \u043B\u0438\u0444\u0442 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0430\u0436\u0430\u043C\u0438" : "\u0421\u0430\u043D\u0443\u0437\u0435\u043B \u0434\u043B\u044F \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B\u0435\u0439";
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
    floors.forEach((floor) => {
      floor.coreGroups.forEach(({ g }) => floor.g.appendChild(g));
    });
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
    function playFloorEnter(floor, dir = 1, withStack = false) {
      if (reduceMotion) return;
      const ease = "cubic-bezier(.16, 1, .3, 1)";
      const dy = dir >= 0 ? 105 : -105;
      floor.g.animate([
        { opacity: 0, transform: `translate(${(-dir * 22).toFixed(0)}px, ${dy}px) scale(.9)` },
        { opacity: 1, transform: "translate(0px, 0px) scale(1)" }
      ], { duration: 680, easing: ease });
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
      const len = floor.outline.getTotalLength();
      if (len) {
        floor.outline.style.strokeDasharray = `${len}`;
        const draw = floor.outline.animate([
          { strokeDashoffset: len, opacity: 0.3 },
          { strokeDashoffset: 0, opacity: 1 }
        ], { duration: 900, easing: ease });
        draw.finished.then(() => {
          floor.outline.style.strokeDasharray = "";
        }).catch(() => {
        });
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
      const cleanup = () => {
        floor.g.style.visibility = "";
      };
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
    function show(id, initial2 = false) {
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
        if (!initial2 && key === prevId && key !== id) playFloorLeave(floor, dir);
      });
      buttons.forEach((btn) => {
        const active = btn.dataset.cemFloorBtn === id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      root.style.setProperty("--floor-color", FLOOR_COLORS[id]);
      if (title) title.textContent = `${id === "-1" ? "\u22121" : id} \u042D\u0442\u0430\u0436`;
      if (sub) sub.textContent = FLOOR_META[id] || "";
      svg.setAttribute("aria-label", `\u0421\u0445\u0435\u043C\u0430 ${id} \u044D\u0442\u0430\u0436\u0430 \u0426\u042D\u041C: ${FLOORS[id].map((p) => p.label).join(", ")}`);
      if (!initial2 && prevId !== id) {
        playFloorEnter(floors.get(id), dir, true);
        animateHeadings();
      }
    }
    buttons.forEach((btn) => {
      btn.style.setProperty("--btn-color", FLOOR_COLORS[btn.dataset.cemFloorBtn] || "#34c5cf");
      btn.addEventListener("click", () => show(btn.dataset.cemFloorBtn));
      btn.addEventListener("keydown", (e) => {
        const step2 = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (!step2) return;
        e.preventDefault();
        const index = buttons.indexOf(btn);
        const next = buttons[(index + step2 + buttons.length) % buttons.length];
        next.focus();
        show(next.dataset.cemFloorBtn);
      });
    });
    const initial = buttons.find((b) => b.classList.contains("is-active")) || buttons.find((b) => b.dataset.cemFloorBtn === "4") || buttons[0];
    show(initial.dataset.cemFloorBtn, true);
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
    if (finePointer && !reduceMotion) {
      let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
      const tick2 = () => {
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        svg.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
        if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(tick2);
        else {
          svg.style.transform = tx || ty ? `translate3d(${tx}px, ${ty}px, 0)` : "";
          raf = 0;
        }
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(tick2);
      };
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
    initGallery();
    initOpticalAlign();
    initPageStart({ onReady: initReveal });
  }
  initApp();
})();
