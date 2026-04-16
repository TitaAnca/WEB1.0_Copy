/**
 * Preloader: construcción del imagotipo (trazo → relleno) y transición al header.
 * Ajusta TIMING (ms) para el ritmo total (~2.5–4s).
 */

const PRELOADER_TIME_MULTIPLIER = 0.75;
const scalePreloaderTime = (ms) => Math.round(ms * PRELOADER_TIME_MULTIPLIER);

const TIMING = {
  bracketStart: scalePreloaderTime(340),
  rightBracketLeadIn: scalePreloaderTime(360),
  pauseAfterBrackets: scalePreloaderTime(140),
  circleStartPause: scalePreloaderTime(90),
  postCenterPause: scalePreloaderTime(80),
  postDotsSilence: scalePreloaderTime(220),
  hold: scalePreloaderTime(480),
  morph: scalePreloaderTime(780),
  expansionHold: scalePreloaderTime(260),
  expansion: scalePreloaderTime(1360),
  whiteHold: scalePreloaderTime(180),
  whiteSettle: scalePreloaderTime(520),
};

const EASE_DRAW_BRACKET = "cubic-bezier(0.44, 0.04, 0.18, 1)";
const EASE_DRAW_DOT = "cubic-bezier(0.3, 0.06, 0.2, 1)";
const EASE_MORPH = "cubic-bezier(0.24, 0.76, 0.2, 1)";
const EASE_EXPANSION = "cubic-bezier(0.46, 0.02, 0.18, 1)";
const NAV_SCROLL_THRESHOLD = 28;

const body = document.body;
const preloader = document.getElementById("preloader");
const strokeLayer = document.querySelector(".stroke-layer");
const fillLayer = document.querySelector(".fill-layer");
const drawPaths = document.querySelectorAll(".stroke-layer .draw-path");
const brandTransition = document.getElementById("brandTransition");
const brandFillSurface = document.getElementById("brandFillSurface");
const brandPanels = document.getElementById("brandPanels");
const brandPanelLeft = document.querySelector(".brand-panel-left");
const brandPanelRight = document.querySelector(".brand-panel-right");
const nav = document.getElementById("siteNav");
const menuToggle = document.getElementById("menuToggle");
const menu = document.getElementById("siteMenu");
const navIntentDot = document.getElementById("navIntentDot");

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function prepareStrokeDash() {
  drawPaths.forEach((el) => {
    const len = el.getTotalLength();
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
  });
}

/** Delicate pencil: thin stroke, light micro-pressure along path (SVG stroke-width units). */
const PENCIL_W = { start: 14, mid: 13.3, end: 14 };

function animateStrokeDraw(el, { duration, easing, delay = 0 }) {
  const len = el.getTotalLength();
  el.style.strokeDasharray = String(len);
  el.style.strokeDashoffset = String(len);
  return new Promise((resolve) => {
    const anim = el.animate(
      [
        { strokeDashoffset: len, opacity: 0.82, strokeWidth: PENCIL_W.start },
        { strokeDashoffset: len * 0.42, opacity: 0.98, strokeWidth: PENCIL_W.mid, offset: 0.48 },
        { strokeDashoffset: 0, opacity: 1, strokeWidth: PENCIL_W.end },
      ],
      {
        duration,
        easing,
        delay,
        fill: "forwards",
      }
    );
    anim.onfinish = () => resolve();
  });
}

async function runDrawSequence() {
  const stage = document.querySelector(".preloader-stage");
  if (stage) {
    stage.animate(
      [
        { transform: "translateY(4px) scale(0.999)" },
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-1px) scale(1)" },
      ],
      { duration: scalePreloaderTime(1400), easing: "cubic-bezier(0.33, 0, 0.22, 1)", fill: "forwards" }
    );
  }

  const left = document.querySelector('[data-name="bracket-left"]');
  const right = document.querySelector('[data-name="bracket-right"]');
  const dotLeft = document.querySelector('[data-name="dot-left"]');
  const dotCenter = document.querySelector('[data-name="dot-center"]');
  const dotRight = document.querySelector('[data-name="dot-right"]');

  // Brackets: slower and weighted, with slight offset for human cadence.
  await wait(TIMING.bracketStart);
  const leftPromise = left
    ? animateStrokeDraw(left, {
        duration: scalePreloaderTime(1102),
        easing: EASE_DRAW_BRACKET,
        delay: scalePreloaderTime(22),
      })
    : Promise.resolve();
  await wait(TIMING.rightBracketLeadIn);
  const rightPromise = right
    ? animateStrokeDraw(right, {
        duration: scalePreloaderTime(910),
        easing: EASE_DRAW_BRACKET,
        delay: scalePreloaderTime(12),
      })
    : Promise.resolve();
  await Promise.all([leftPromise, rightPromise]);

  // Micro breath after bracket construction.
  await wait(TIMING.pauseAfterBrackets);

  // Breath before inner dots to create a visual phrase.
  await wait(TIMING.circleStartPause);

  // Dots: faster and slightly irregular, never perfectly synchronized.
  if (dotCenter) {
    await animateStrokeDraw(dotCenter, {
      duration: scalePreloaderTime(396),
      easing: EASE_DRAW_DOT,
      delay: scalePreloaderTime(10),
    });
  }
  await wait(TIMING.postCenterPause);

  const leftDotPromise = dotLeft
    ? animateStrokeDraw(dotLeft, {
        duration: scalePreloaderTime(342),
        easing: EASE_DRAW_DOT,
        delay: scalePreloaderTime(14),
      })
    : Promise.resolve();
  await wait(scalePreloaderTime(56));
  const rightDotPromise = dotRight
    ? animateStrokeDraw(dotRight, {
        duration: scalePreloaderTime(378),
        easing: EASE_DRAW_DOT,
        delay: scalePreloaderTime(4),
      })
    : Promise.resolve();
  await Promise.all([leftDotPromise, rightDotPromise]);

  // Quiet beat before the symbol resolves into solid color.
  await wait(TIMING.postDotsSilence);
}

function animateFinish(el, keyframes, options) {
  return new Promise((resolve) => {
    if (!el) {
      resolve();
      return;
    }
    const anim = el.animate(keyframes, options);
    anim.onfinish = () => resolve();
  });
}

function whenAnimDone(anim) {
  if (anim && typeof anim.finished !== "undefined") {
    return anim.finished;
  }
  return new Promise((resolve) => {
    if (!anim) {
      resolve();
      return;
    }
    anim.onfinish = () => resolve();
  });
}

async function runMorph() {
  const blendPulse = document.querySelector(".preloader-stage");
  if (blendPulse) {
    blendPulse.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.006)" },
        { transform: "scale(1.002)" },
        { transform: "scale(1)" },
      ],
      { duration: TIMING.morph + scalePreloaderTime(200), easing: "cubic-bezier(0.28, 0, 0.22, 1)", fill: "none" }
    );
  }

  await Promise.all([
    animateFinish(
      strokeLayer,
      [
        { opacity: 1, offset: 0 },
        { opacity: 0.66, offset: 0.42 },
        { opacity: 0.16, offset: 0.82 },
        { opacity: 0, offset: 1 },
      ],
      {
        duration: TIMING.morph + scalePreloaderTime(120),
        easing: EASE_MORPH,
        fill: "forwards",
      }
    ),
    animateFinish(
      fillLayer,
      [
        { opacity: 0, offset: 0 },
        { opacity: 0.04, offset: 0.2 },
        { opacity: 0.72, offset: 0.72 },
        { opacity: 1, offset: 1 },
      ],
      {
        duration: TIMING.morph,
        delay: scalePreloaderTime(80),
        easing: EASE_MORPH,
        fill: "forwards",
      }
    ),
  ]);
}

/**
 * Expansion + reveal:
 * 1) symbol remains on red field
 * 2) white surface expands from the symbol center
 * 3) white settles softly before revealing page background
 */
async function runExpansionReveal() {
  if (!brandTransition || !brandFillSurface) return;

  brandTransition.classList.add("is-active");
  brandFillSurface.style.opacity = "0";
  brandFillSurface.style.clipPath = "circle(0% at 50% 50%)";
  if (brandPanels) brandPanels.style.opacity = "0";
  if (brandPanelLeft) brandPanelLeft.style.transform = "translateX(0)";
  if (brandPanelRight) brandPanelRight.style.transform = "translateX(0)";

  const fillAnim = brandFillSurface.animate(
    [
      { opacity: 0, clipPath: "circle(3% at 50% 50%)", offset: 0 },
      { opacity: 0.42, clipPath: "circle(18% at 50% 50%)", offset: 0.28 },
      { opacity: 1, clipPath: "circle(56% at 50% 50%)", offset: 0.64 },
      { opacity: 1, clipPath: "circle(200% at 50% 50%)", offset: 1 },
    ],
    {
      duration: TIMING.expansion,
      easing: "cubic-bezier(0.44, 0, 0.22, 1)",
      fill: "forwards",
    }
  );
  await whenAnimDone(fillAnim);

  // Lock out the underlying preloader while the white transition layer is
  // still fully opaque, so no intermediate frame can leak underneath it.
  if (preloader) {
    preloader.style.opacity = "0";
    preloader.style.visibility = "hidden";
    preloader.style.pointerEvents = "none";
  }

  await wait(TIMING.whiteHold);
  const settle = brandTransition.animate(
    [
      { opacity: 1, offset: 0 },
      { opacity: 0.992, offset: 0.45 },
      { opacity: 0, offset: 1 },
    ],
    {
      duration: TIMING.whiteSettle,
      easing: "cubic-bezier(0.22, 0.82, 0.2, 1)",
      fill: "forwards",
    }
  );
  await whenAnimDone(settle);
  brandTransition.classList.remove("is-active");
  brandTransition.style.opacity = "";
}

async function completePreloader() {
  const svg = document.querySelector(".preloader-stage .brand-mark-svg");
  if (svg) svg.remove();

  if (preloader) {
    preloader.classList.add("is-done");
    preloader.setAttribute("aria-hidden", "true");
    preloader.style.opacity = "";
    preloader.style.visibility = "";
    preloader.style.pointerEvents = "";
  }
  body.classList.remove("preloading");

  // Reveal landing only after the transition layer is fully out of the stack.
  body.classList.add("post-intro", "site-revealed");

  const hero = document.getElementById("inicio");
  if (hero) hero.classList.add("is-visible");

  if (nav) {
    nav.classList.remove("floating-nav--intro");
    nav.classList.add("is-ready");
    nav.setAttribute("aria-hidden", "false");
  }

  await nextFrame();
  await nextFrame();
  handleScrollNavState();
}

async function runReducedMotionIntro() {
  if (strokeLayer) strokeLayer.style.opacity = "0";
  if (fillLayer) fillLayer.style.opacity = "1";
  await wait(scalePreloaderTime(160));
  if (preloader) {
    const fade = preloader.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: scalePreloaderTime(380),
      easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
      fill: "forwards",
    });
    await whenAnimDone(fade);
  }
  await completePreloader();
}

async function runPreloader() {
  const svg = document.querySelector(".preloader-stage .brand-mark-svg");
  if (!preloader || !svg) {
    body.classList.remove("preloading");
    if (preloader) {
      preloader.classList.add("is-done");
      preloader.setAttribute("aria-hidden", "true");
    }
    await completePreloader();
    return;
  }

  body.classList.add("preloading");
  prepareStrokeDash();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    await runReducedMotionIntro();
    return;
  }

  try {
    await runDrawSequence();
    await wait(TIMING.hold);
    await runMorph();
    await wait(TIMING.expansionHold);
    await runExpansionReveal();
    await completePreloader();
  } catch (e) {
    console.error(e);
    await completePreloader();
  }
}

function handleScrollNavState() {
  if (window.scrollY > NAV_SCROLL_THRESHOLD) {
    body.classList.add("nav-scrolled");
  } else {
    body.classList.remove("nav-scrolled");
  }
}

function setupRevealObserver() {
  const revealItems = document.querySelectorAll("[data-reveal]");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      rootMargin: "0px 0px -12% 0px",
      threshold: 0.18,
    }
  );

  revealItems.forEach((item) => observer.observe(item));
}

function setupMobileMenu() {
  if (!menuToggle || !menu || !nav) return;

  const menuLinks = Array.from(menu.querySelectorAll("a"));
  const isDesktop = () => window.matchMedia("(min-width: 901px)").matches;
  let intentClearTimer = null;
  let intentShowTimer = null;

  const moveIntentDotTo = (link, { show = true } = {}) => {
    if (!navIntentDot || !link || !isDesktop()) return;
    const menuRect = menu.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const x = linkRect.left - menuRect.left + linkRect.width / 2 - 3.5;
    const y = linkRect.bottom - menuRect.top + 6;
    menu.style.setProperty("--dot-x", `${x}px`);
    menu.style.setProperty("--dot-y", `${y}px`);
    if (show) {
      if (intentShowTimer) clearTimeout(intentShowTimer);
      intentShowTimer = setTimeout(() => {
        menu.classList.add("dot-visible");
      }, 55);
    }
  };

  const hideIntentDot = () => {
    if (!navIntentDot) return;
    if (intentShowTimer) {
      clearTimeout(intentShowTimer);
      intentShowTimer = null;
    }
    menu.classList.remove("dot-visible");
  };

  const getSectionLink = () => {
    const ids = ["inicio", "nosotros", "enfoque", "contacto"];
    const midpoint = window.innerHeight * 0.34;
    let activeId = "inicio";
    ids.forEach((id) => {
      const section = document.getElementById(id);
      if (!section) return;
      const top = section.getBoundingClientRect().top;
      if (top <= midpoint) activeId = id;
    });
    return menu.querySelector(`a[href="#${activeId}"]`) || menuLinks[0];
  };

  const refreshIntentDot = () => {
    if (!isDesktop()) return;
    const activeLink = getSectionLink();
    if (activeLink) moveIntentDotTo(activeLink, { show: menu.classList.contains("dot-visible") || nav.classList.contains("menu-open") });
  };

  const closeMenu = () => {
    menu.classList.remove("is-open");
    nav.classList.remove("menu-open");
    nav.classList.remove("nav-intent");
    menuToggle.setAttribute("aria-expanded", "false");
    if (isDesktop()) {
      const activeLink = getSectionLink();
      if (activeLink) moveIntentDotTo(activeLink, { show: false });
      setTimeout(hideIntentDot, 140);
    } else {
      hideIntentDot();
    }
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = !menu.classList.contains("is-open");
    menu.classList.toggle("is-open", isOpen);
    nav.classList.toggle("menu-open", isOpen);
    nav.classList.toggle("nav-intent", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    if (isDesktop()) {
      const activeLink = getSectionLink();
      if (activeLink) moveIntentDotTo(activeLink, { show: isOpen });
    }
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("mouseenter", () => moveIntentDotTo(link));
    link.addEventListener("focus", () => moveIntentDotTo(link));
    link.addEventListener("click", () => {
      closeMenu();
    });
  });

  nav.addEventListener("pointerenter", () => {
    if (!isDesktop()) return;
    nav.classList.add("nav-intent");
    const activeLink = getSectionLink();
    if (activeLink) moveIntentDotTo(activeLink);
  });

  nav.addEventListener("pointerleave", () => {
    if (!isDesktop() || nav.classList.contains("menu-open")) return;
    nav.classList.remove("nav-intent");
    hideIntentDot();
  });

  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  window.addEventListener("pointermove", (event) => {
    if (!isDesktop() || nav.classList.contains("menu-open")) return;
    const nearTop = event.clientY <= 120;
    if (nearTop) {
      nav.classList.add("nav-intent");
      if (intentClearTimer) {
        clearTimeout(intentClearTimer);
        intentClearTimer = null;
      }
      const activeLink = getSectionLink();
      if (activeLink) moveIntentDotTo(activeLink);
      return;
    }

    if (intentClearTimer) clearTimeout(intentClearTimer);
    intentClearTimer = setTimeout(() => {
      nav.classList.remove("nav-intent");
      hideIntentDot();
    }, 280);
  }, { passive: true });

  window.addEventListener("scroll", refreshIntentDot, { passive: true });
  window.addEventListener("resize", () => {
    if (!isDesktop()) {
      nav.classList.remove("nav-intent");
      hideIntentDot();
    }
    refreshIntentDot();
  });

  // Seed a location for the dot from the active section.
  refreshIntentDot();
}

window.addEventListener("load", async () => {
  setupMobileMenu();
  handleScrollNavState();
  await runPreloader();
  setupRevealObserver();
});

window.addEventListener("scroll", handleScrollNavState, { passive: true });
