/**
 * Preloader: construcción del imagotipo (trazo → relleno) y transición al header.
 * Ajusta TIMING (ms) para el ritmo total (~2.5–4s).
 */

const TIMING = {
  guidesFadeIn: 220,
  bracketStart: 340,
  rightBracketLeadIn: 360,
  pauseAfterBrackets: 140,
  circleStartPause: 90,
  postCenterPause: 80,
  postDotsSilence: 220,
  hold: 480,
  morph: 780,
  expansionHold: 260,
  expansion: 1360,
  redHold: 12,
  opening: 980,
  openingSkew: 32,
  landingRevealLag: 140,
};

const EASE_DRAW_BRACKET = "cubic-bezier(0.44, 0.04, 0.18, 1)";
const EASE_DRAW_DOT = "cubic-bezier(0.3, 0.06, 0.2, 1)";
const EASE_MORPH = "cubic-bezier(0.24, 0.76, 0.2, 1)";
const EASE_GUIDES = "cubic-bezier(0.32, 0, 0.18, 1)";
const EASE_EXPANSION = "cubic-bezier(0.46, 0.02, 0.18, 1)";
const EASE_OPENING = "cubic-bezier(0.54, 0.02, 0.18, 1)";
const NAV_SCROLL_THRESHOLD = 28;

const body = document.body;
const preloader = document.getElementById("preloader");
const gridPaper = document.querySelector(".grid-paper");
const guides = document.querySelector(".construction-guides");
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

function prepareStrokeDash() {
  drawPaths.forEach((el) => {
    const len = el.getTotalLength();
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
  });
}

/** Delicate pencil: thin stroke, light micro-pressure along path (SVG stroke-width units). */
const PENCIL_W = { start: 12, mid: 11.4, end: 12 };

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
  await wait(TIMING.guidesFadeIn);
  if (guides) {
    guides.classList.add("is-visible");
    guides.animate(
      [{ opacity: 0.12 }, { opacity: 0.34 }, { opacity: 0.26 }],
      { duration: 900, easing: EASE_GUIDES, fill: "forwards" }
    );
  }

  const stage = document.querySelector(".preloader-stage");
  if (stage) {
    stage.animate(
      [
        { transform: "translateY(4px) scale(0.999)" },
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-1px) scale(1)" },
      ],
      { duration: 1400, easing: "cubic-bezier(0.33, 0, 0.22, 1)", fill: "forwards" }
    );
  }

  const left = document.querySelector('[data-name="bracket-left"]');
  const right = document.querySelector('[data-name="bracket-right"]');
  const dotLeft = document.querySelector('[data-name="dot-left"]');
  const dotCenter = document.querySelector('[data-name="dot-center"]');
  const dotRight = document.querySelector('[data-name="dot-right"]');

  // Brackets: slower and weighted, with slight offset for human cadence.
  await wait(TIMING.bracketStart - TIMING.guidesFadeIn);
  const leftPromise = left
    ? animateStrokeDraw(left, {
        duration: 1102,
        easing: EASE_DRAW_BRACKET,
        delay: 22,
      })
    : Promise.resolve();
  await wait(TIMING.rightBracketLeadIn);
  const rightPromise = right
    ? animateStrokeDraw(right, {
        duration: 910,
        easing: EASE_DRAW_BRACKET,
        delay: 12,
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
      duration: 396,
      easing: EASE_DRAW_DOT,
      delay: 10,
    });
  }
  await wait(TIMING.postCenterPause);

  const leftDotPromise = dotLeft
    ? animateStrokeDraw(dotLeft, {
        duration: 342,
        easing: EASE_DRAW_DOT,
        delay: 14,
      })
    : Promise.resolve();
  await wait(56);
  const rightDotPromise = dotRight
    ? animateStrokeDraw(dotRight, {
        duration: 378,
        easing: EASE_DRAW_DOT,
        delay: 4,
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
  if (guides) {
    guides.classList.remove("is-visible");
    guides.animate(
      [{ opacity: 0.4 }, { opacity: 0 }],
      { duration: 440, fill: "forwards", easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
    );
  }
  if (gridPaper) gridPaper.classList.add("is-soft");

  const blendPulse = document.querySelector(".preloader-stage");
  if (blendPulse) {
    blendPulse.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.006)" },
        { transform: "scale(1.002)" },
        { transform: "scale(1)" },
      ],
      { duration: TIMING.morph + 200, easing: "cubic-bezier(0.28, 0, 0.22, 1)", fill: "none" }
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
        duration: TIMING.morph + 120,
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
        delay: 80,
        easing: EASE_MORPH,
        fill: "forwards",
      }
    ),
  ]);
}

/**
 * Expansion + reveal:
 * 1) symbol presence
 * 2) clean red surface fills screen
 * 3) red surface opens in two horizontal panels
 */
async function runExpansionReveal() {
  if (!brandTransition || !brandFillSurface || !brandPanels || !brandPanelLeft || !brandPanelRight) return;

  brandTransition.classList.add("is-active");
  brandFillSurface.style.opacity = "0";
  brandFillSurface.style.clipPath = "circle(0% at 50% 50%)";
  brandPanels.style.opacity = "0";
  brandPanelLeft.style.transform = "translateX(0)";
  brandPanelRight.style.transform = "translateX(0)";

  if (gridPaper) {
    gridPaper.animate([{ opacity: 0.22 }, { opacity: 0 }], {
      duration: TIMING.expansion,
      easing: EASE_EXPANSION,
      fill: "forwards",
    });
  }

  const fillAnim = brandFillSurface.animate(
    [
      { opacity: 0, clipPath: "circle(4% at 50% 50%)" },
      { opacity: 1, clipPath: "circle(38% at 50% 50%)", offset: 0.56 },
      { opacity: 1, clipPath: "circle(145% at 50% 50%)", offset: 1 },
    ],
    {
      duration: TIMING.expansion,
      easing: EASE_EXPANSION,
      fill: "forwards",
    }
  );
  await whenAnimDone(fillAnim);

  // Micro pause with fully red field.
  await wait(TIMING.redHold);

  brandPanels.style.opacity = "1";
  const openLeft = brandPanelLeft.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(-101%)" }],
    { duration: TIMING.opening + TIMING.openingSkew, easing: EASE_OPENING, fill: "forwards" }
  );
  const openRight = brandPanelRight.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(101%)" }],
    { duration: TIMING.opening - TIMING.openingSkew, delay: 24, easing: EASE_OPENING, fill: "forwards" }
  );
  await Promise.all([whenAnimDone(openLeft), whenAnimDone(openRight)]);

  await wait(70);
  brandTransition.classList.remove("is-active");
}

async function completePreloader() {
  const svg = document.querySelector(".preloader-stage .brand-mark-svg");
  if (svg) svg.remove();

  if (preloader) {
    preloader.classList.add("is-done");
    preloader.setAttribute("aria-hidden", "true");
  }
  body.classList.remove("preloading");

  if (nav) {
    nav.classList.remove("floating-nav--intro");
    nav.classList.add("is-ready");
    nav.setAttribute("aria-hidden", "false");
  }

  await wait(TIMING.landingRevealLag);
  body.classList.add("post-intro", "site-revealed");

  const hero = document.getElementById("inicio");
  if (hero) hero.classList.add("is-visible");

  handleScrollNavState();
}

async function runReducedMotionIntro() {
  if (guides) guides.style.opacity = "0";
  if (strokeLayer) strokeLayer.style.opacity = "0";
  if (fillLayer) fillLayer.style.opacity = "1";
  if (gridPaper) gridPaper.classList.add("is-soft");
  await wait(160);
  if (preloader) {
    const fade = preloader.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 380,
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

window.addEventListener("load", () => {
  runPreloader();
  setupRevealObserver();
  setupMobileMenu();
  handleScrollNavState();
});

window.addEventListener("scroll", handleScrollNavState, { passive: true });
