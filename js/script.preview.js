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
      $$("#hero [data-split], #hero [data-reveal]").forEach((el, i) => {
        setTimeout(() => el.classList.add("is-visible"), 100 + i * 70);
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
      (el) => !el.closest("#hero") && !el.classList.contains("is-visible")
    );
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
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
    targets.forEach((el) => observer.observe(el));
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

  // js/components/header.js
  function initHeader() {
    const header = $("#header");
    if (!header) return;
    const progress = $("[data-scroll-progress]", header);
    onFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    });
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
      const covered = blockers.some((el) => {
        const r = el.getBoundingClientRect();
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
  function animate(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.countSuffix || "";
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / DURATION);
      const eased = 1 - (1 - k) ** 4;
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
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
    items.forEach((el) => observer.observe(el));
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
    form.querySelectorAll(".is-error").forEach((el) => el.classList.remove("is-error"));
    errors.forEach(({ field }) => {
      const box = field.closest(".form__control") || field.closest(".form__agree");
      box == null ? void 0 : box.classList.add("is-error");
    });
  }
  function initBookingForm() {
    const form = $("[data-booking-form]");
    if (!form) return;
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

  // js/components/ai-cell.js
  var TEAL = [42, 170, 184];
  var CORAL = [252, 124, 98];
  var AMBER = [252, 196, 124];
  var rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  var rand = (a, b) => a + Math.random() * (b - a);
  function initAiCell() {
    const toggle = $("[data-messenger-toggle]");
    const root = $("[data-messenger]");
    const canvas = $("[data-ai-cell]", toggle || document);
    if (!toggle || !root || !canvas) return;
    const ctx2 = canvas.getContext("2d");
    if (!ctx2) return;
    let W = 0, H = 0, R = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const size = canvas.clientWidth || 84;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
      W = H = size;
      R = size * 0.4;
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    const palette = [TEAL, CORAL, AMBER];
    const stars = Array.from({ length: 30 }, (_, i) => {
      const inNucleus = i < 14;
      return {
        inNucleus,
        a: rand(0, Math.PI * 2),
        // угол на орбите
        d: inNucleus ? rand(0.05, 0.32) : rand(0.45, 0.8),
        // расстояние от центра ядра / клетки
        sp: rand(0.15, 0.45) * (Math.random() < 0.5 ? -1 : 1),
        // скорость
        s: inNucleus ? rand(0.035, 0.07) : rand(0.03, 0.06),
        // размер
        c: inNucleus ? Math.random() < 0.5 ? [255, 255, 255] : AMBER : palette[i % 3],
        p: rand(0, Math.PI * 2)
      };
    });
    const organelles = Array.from({ length: 4 }, (_, i) => ({
      a: i / 4 * Math.PI * 2 + rand(-0.3, 0.3),
      d: rand(0.55, 0.72),
      sp: rand(0.05, 0.12),
      rot: rand(0, Math.PI),
      c: [TEAL, AMBER, CORAL, TEAL][i],
      len: rand(0.14, 0.2)
    }));
    const blobs = [
      { c: TEAL, a: 0, sp: 0.23, d: 0.35 },
      { c: AMBER, a: 2.1, sp: -0.19, d: 0.4 },
      { c: CORAL, a: 4.2, sp: 0.15, d: 0.3 }
    ];
    let hover = 0, hoverT = 0, open2 = 0, openT = 0;
    const lean = { x: 0, y: 0 }, leanT = { x: 0, y: 0 };
    let gesture = null;
    let nextGesture = performance.now() + 3500;
    toggle.addEventListener("pointerenter", () => {
      hoverT = 1;
    });
    toggle.addEventListener("pointerleave", () => {
      hoverT = 0;
    });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = toggle.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const k = d < 360 ? 1 - d / 360 : 0;
      leanT.x = d ? dx / d * k : 0;
      leanT.y = d ? dy / d * k : 0;
    }, { passive: true });
    new MutationObserver(() => {
      openT = root.classList.contains("is-open") ? 1 : 0;
    }).observe(root, { attributes: true, attributeFilter: ["class"] });
    function star(x, y, s, rot) {
      const k = 0.16;
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.rotate(rot);
      ctx2.beginPath();
      ctx2.moveTo(0, -s);
      ctx2.bezierCurveTo(s * k, -s * k, s * k, -s * k, s, 0);
      ctx2.bezierCurveTo(s * k, s * k, s * k, s * k, 0, s);
      ctx2.bezierCurveTo(-s * k, s * k, -s * k, s * k, -s, 0);
      ctx2.bezierCurveTo(-s * k, -s * k, -s * k, -s * k, 0, -s);
      ctx2.closePath();
      ctx2.fill();
      ctx2.lineJoin = "round";
      ctx2.lineWidth = s * 0.25;
      ctx2.stroke();
      ctx2.restore();
    }
    function wobblyPath(cx, cy, r, t, amp, seed) {
      ctx2.beginPath();
      const n = 72;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2;
        const rr = r * (1 + amp * Math.sin(3 * a + t * 0.9 + seed) + amp * 0.6 * Math.sin(5 * a - t * 1.3 + seed * 2) + amp * 0.4 * Math.sin(2 * a + t * 0.5));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i) ctx2.lineTo(x, y);
        else ctx2.moveTo(x, y);
      }
      ctx2.closePath();
    }
    function draw(now) {
      const t = now / 1e3;
      hover += (hoverT - hover) * 0.1;
      open2 += (openT - open2) * 0.12;
      lean.x += (leanT.x - lean.x) * 0.06;
      lean.y += (leanT.y - lean.y) * 0.06;
      if (!gesture && !openT && now > nextGesture) {
        gesture = { kind: ["breath", "sparkle", "stretch"][Math.floor(Math.random() * 3)], t0: now };
        nextGesture = now + 6500 + Math.random() * 5e3;
      }
      let breath = 0, sparkle = 0, stretch = 0;
      if (gesture) {
        const g = (now - gesture.t0) / 1e3;
        const dur = gesture.kind === "stretch" ? 1.8 : 1.1;
        const k = Math.sin(Math.min(1, g / dur) * Math.PI);
        if (gesture.kind === "breath") breath = k;
        if (gesture.kind === "sparkle") sparkle = k;
        if (gesture.kind === "stretch") stretch = k;
        if (g > dur) gesture = null;
      }
      const speed = 1 + hover * 0.8;
      const cx = W / 2, cy = H / 2;
      const Rm = R * (1 + 0.035 * Math.sin(t * 1.4) + breath * 0.06 + hover * 0.04);
      const inner = 1 - open2 * 0.65;
      ctx2.clearRect(0, 0, W, H);
      const glow = ctx2.createRadialGradient(cx, cy, Rm * 0.8, cx, cy, Rm * 1.25);
      glow.addColorStop(0, rgba(TEAL, 0.16 + hover * 0.1));
      glow.addColorStop(1, rgba(TEAL, 0));
      ctx2.fillStyle = glow;
      ctx2.fillRect(0, 0, W, H);
      wobblyPath(cx, cy, Rm, t * speed, 0.014, 0);
      const body = ctx2.createRadialGradient(cx - Rm * 0.35, cy - Rm * 0.4, Rm * 0.1, cx, cy, Rm * 1.05);
      body.addColorStop(0, "rgba(255,255,255,0.96)");
      body.addColorStop(0.6, "rgba(236,248,249,0.86)");
      body.addColorStop(1, rgba(TEAL, 0.32));
      ctx2.fillStyle = body;
      ctx2.fill();
      ctx2.save();
      ctx2.clip();
      blobs.forEach((b) => {
        const a = b.a + t * b.sp * speed;
        const x = cx + Math.cos(a) * Rm * b.d, y = cy + Math.sin(a) * Rm * b.d;
        const g = ctx2.createRadialGradient(x, y, 0, x, y, Rm * 0.75);
        g.addColorStop(0, rgba(b.c, 0.3 * inner));
        g.addColorStop(1, rgba(b.c, 0));
        ctx2.fillStyle = g;
        ctx2.fillRect(0, 0, W, H);
      });
      organelles.forEach((o) => {
        const a = o.a + t * o.sp * speed;
        const x = cx + Math.cos(a) * Rm * o.d, y = cy + Math.sin(a) * Rm * o.d;
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate(o.rot + t * 0.3);
        ctx2.beginPath();
        ctx2.ellipse(0, 0, Rm * o.len, Rm * o.len * 0.42, 0, 0, Math.PI * 2);
        ctx2.fillStyle = rgba(o.c, 0.28 * inner);
        ctx2.strokeStyle = rgba(o.c, 0.65 * inner);
        ctx2.lineWidth = 0.8;
        ctx2.fill();
        ctx2.stroke();
        ctx2.restore();
      });
      const nx = cx + Rm * (0.06 + lean.x * 0.14) + Math.sin(t * 0.6) * Rm * 0.04;
      const ny = cy + Rm * (0.04 + lean.y * 0.14) + Math.cos(t * 0.5) * Rm * 0.04;
      const Rn = Rm * (0.42 + hover * 0.04 + breath * 0.03);
      ctx2.save();
      ctx2.translate(nx, ny);
      ctx2.scale(1 + stretch * 0.16, 1 - stretch * 0.1);
      wobblyPath(0, 0, Rn, t * speed * 1.3, 0.04, 1.7);
      const core = ctx2.createRadialGradient(-Rn * 0.25, -Rn * 0.3, Rn * 0.05, 0, 0, Rn);
      core.addColorStop(0, rgba(AMBER, 0.95 * inner + 0.05));
      core.addColorStop(0.5, rgba(CORAL, 0.85 * inner + 0.05));
      core.addColorStop(1, rgba(TEAL, 0.8 * inner + 0.05));
      ctx2.fillStyle = core;
      ctx2.fill();
      ctx2.lineWidth = 1;
      ctx2.strokeStyle = `rgba(255,255,255,${0.7 * inner})`;
      ctx2.stroke();
      const nl = ctx2.createRadialGradient(Rn * 0.15, Rn * 0.12, 0, Rn * 0.15, Rn * 0.12, Rn * 0.38);
      nl.addColorStop(0, rgba(CORAL, 0.75 * inner));
      nl.addColorStop(1, rgba(CORAL, 0));
      ctx2.fillStyle = nl;
      ctx2.beginPath();
      ctx2.arc(Rn * 0.15, Rn * 0.12, Rn * 0.38, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.restore();
      stars.forEach((s) => {
        const a = s.a + t * s.sp * speed;
        const ox = s.inNucleus ? nx : cx, oy = s.inNucleus ? ny : cy;
        const dist = (s.inNucleus ? Rn / 0.42 : Rm) * s.d * (1 + Math.sin(t * 0.8 + s.p) * 0.06);
        const x = ox + Math.cos(a) * dist, y = oy + Math.sin(a) * dist;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.3 * speed + s.p) + sparkle * 0.6;
        const size = Rm * s.s * (0.8 + tw * 0.5 + sparkle * 0.5);
        const alpha = Math.min(1, 0.35 + tw * 0.6) * inner;
        ctx2.fillStyle = rgba(s.c, alpha);
        ctx2.strokeStyle = rgba(s.c, alpha);
        star(x, y, size, a * 0.5 + t * 0.4);
      });
      ctx2.restore();
      wobblyPath(cx, cy, Rm, t * speed, 0.014, 0);
      ctx2.lineWidth = 1.4;
      ctx2.strokeStyle = rgba(TEAL, 0.55 + hover * 0.2);
      ctx2.stroke();
      wobblyPath(cx, cy, Rm * 0.93, t * speed, 0.014, 0.4);
      ctx2.lineWidth = 1;
      ctx2.strokeStyle = "rgba(255,255,255,0.75)";
      ctx2.stroke();
      const hl = ctx2.createRadialGradient(cx - Rm * 0.42, cy - Rm * 0.48, 0, cx - Rm * 0.42, cy - Rm * 0.48, Rm * 0.42);
      hl.addColorStop(0, "rgba(255,255,255,0.9)");
      hl.addColorStop(1, "rgba(255,255,255,0)");
      ctx2.fillStyle = hl;
      ctx2.beginPath();
      ctx2.ellipse(cx - Rm * 0.42, cy - Rm * 0.48, Rm * 0.42, Rm * 0.26, -0.6, 0, Math.PI * 2);
      ctx2.fill();
    }
    if (reducedMotion.matches) {
      draw(0);
      return;
    }
    const loop = (now) => {
      draw(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // js/components/cursor.js
  function initCursor() {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const cursor = $("[data-cursor]");
    const preview = $("[data-cursor-preview]");
    if (!cursor) return;
    const previewTargets = $$("[data-preview]");
    const images = previewTargets.map((el) => {
      const img = new Image();
      img.src = el.dataset.preview;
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
    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        if (!isDesktop()) return;
        const rect = el.getBoundingClientRect();
        const dx = e.clientX - rect.left - rect.width / 2;
        const dy = e.clientY - rect.top - rect.height / 2;
        el.style.transform = `translate(${dx * 0.18}px, ${dy * 0.18}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "transform .8s var(--ease)";
        el.style.transform = "";
        setTimeout(() => {
          el.style.transition = "";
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

  // js/components/inline-svg.js
  function initInlineSvg() {
    $$("[data-inline-svg]").forEach(async (frame) => {
      var _a;
      try {
        const response = await fetch(frame.dataset.inlineSvg);
        if (!response.ok) return;
        const text = await response.text();
        const doc = new DOMParser().parseFromString(text, "image/svg+xml");
        const svg = doc.documentElement;
        if (svg.nodeName.toLowerCase() !== "svg") return;
        const alt = (_a = frame.querySelector("img")) == null ? void 0 : _a.alt;
        svg.setAttribute("role", "img");
        if (alt) svg.setAttribute("aria-label", alt);
        frame.replaceChildren(document.importNode(svg, true));
      } catch {
      }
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
    const pins = $$("[data-tour-pin]", root).map((el) => ({
      el,
      u: parseFloat(el.dataset.u),
      v: parseFloat(el.dataset.v),
      btn: $(".tour-pin__dot", el)
    }));
    let mode = null;
    let touched = false;
    let visible = false;
    const t0 = performance.now();
    const W = () => root.clientWidth;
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
        if (bw < W() * 1.15) {
          bw = W() * 1.15;
          bh = bw / a;
        }
        return [bw * this.zoom, bh * this.zoom];
      },
      clamp() {
        this.tz = Math.min(3, Math.max(1, this.tz));
        const a = (img.naturalWidth || 2) / (img.naturalHeight || 1);
        let bw = H() * a, bh = H();
        if (bw < W() * 1.15) {
          bw = W() * 1.15;
          bh = bw / a;
        }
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
        return (u, v) => [(this.x + u * dw) / W(), (this.y + v * dh) / H()];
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
          if (show) p.el.style.transform = `translate(${q[0] * W()}px, ${q[1] * H()}px)`;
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

  // js/components/optical-align.js
  var SELECTOR = "[data-optical]";
  var GAP = 0.5;
  var ctx = document.createElement("canvas").getContext("2d");
  function bearing(el, char) {
    const cs = getComputedStyle(el);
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
    initHeader();
    initMobileMenu();
    initSideNav();
    initCemBadge();
    initHeroVideo();
    initGenerations();
    initTabs();
    initCounters();
    initDoctorsSlider();
    initModals();
    initBookingForm();
    initDirectionPrefill();
    initMessenger();
    initAiCell();
    initCursor();
    initParallax();
    initMagnetic();
    initSmoothScroll();
    initContrast();
    initInlineSvg();
    initInteriorTour();
    initGallery();
    initOpticalAlign();
    initPageStart({ onReady: initReveal });
  }
  initApp();
})();
