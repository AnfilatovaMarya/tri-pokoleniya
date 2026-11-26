/*
  Три поколения — точка входа скриптов (ES-модуль, подключается с type="module").
  Каждый компонент сам находит свою разметку по data-атрибутам
  и ничего не делает, если её нет на странице — поэтому script.js
  можно подключать на всех страницах сайта.
*/

import { initViewport } from "./utils/viewport.js";
import { initTypograph } from "./utils/typograph.js";

import { initHeroTitle } from "./components/hero-title.js";
import { initPageStart } from "./components/page-start.js";
import { initReveal } from "./components/reveal.js";
import { initMobileMenu } from "./components/mobile-menu.js";
import { initSideNav } from "./components/side-nav.js";
import { initCemBadge } from "./components/cem-badge.js";
import { initHeaderSearch } from "./components/header-search.js";
import { initAssistant } from "./components/assistant.js";
import { initHeroVideo } from "./components/hero-video.js";
import { initGenerations } from "./components/generations.js";
import { initTabs } from "./components/tabs.js";
import { initCounters } from "./components/counters.js";
import { initDoctorsSlider } from "./components/doctors-slider.js";
import { initModals } from "./components/modal.js";
import { initBookingForm } from "./components/booking-form.js";
import { initDirectionPrefill } from "./components/direction-prefill.js";
import { initMessenger } from "./components/messenger.js";
import { initAiOrb } from "./components/ai-orb.js";
import { initCursor } from "./components/cursor.js";
import { initParallax } from "./components/parallax.js";
import { initMagnetic } from "./components/magnetic.js";
import { initSmoothScroll } from "./components/smooth-scroll.js";
import { initContrast } from "./components/contrast.js";
import { initInlineSvg } from "./components/inline-svg.js";
import { initInteriorTour } from "./components/interior-tour.js";
import { initGallery } from "./components/gallery.js";
import { initOpticalAlign } from "./components/optical-align.js";

function initApp() {
  initViewport();
  initHeroTitle();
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
  initInlineSvg();
  initInteriorTour();
  initGallery();
  initOpticalAlign();

  // Последним: анимации первого экрана и появление блоков при прокрутке
  initPageStart({ onReady: initReveal });
}

initApp();
