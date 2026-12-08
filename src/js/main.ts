import { extractWaterContours } from './isobath/contours';
import { evaluateHydrographicField } from './isobath/hydrography';
import { DEFAULT_CONFIG } from './isobath/presets';
import { IsobathThemeMode, renderContoursToCanvas } from './isobath/renderer';
import { PatternConfig, WaterRipple } from './isobath/types/pattern';

const reducedMotionQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function prefersReducedMotion(): boolean {
  return reducedMotionQuery ? reducedMotionQuery.matches : false;
}

interface CanvasControllerOptions {
  canvas: HTMLCanvasElement;
  config: PatternConfig;
  theme: IsobathThemeMode;
  interactive: boolean;
  animate: boolean;
  maxGridDim?: number;
}

function createIsobathCanvasController(options: CanvasControllerOptions) {
  const { canvas, config, theme, interactive, animate, maxGridDim = 88 } = options;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  const ripples: WaterRipple[] = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId: number | null = null;
  let startTime = performance.now();
  let lastPointerTime = 0;
  let lastPointerX = -1;
  let lastPointerY = -1;
  let isVisible = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (nextW === width && nextH === height && nextDpr === dpr) return;

    width = nextW;
    height = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function renderFrame(elapsedSec: number) {
    if (width <= 0 || height <= 0) return;

    const aspect = width / height;
    const cols = aspect >= 1 ? maxGridDim : Math.max(44, Math.round(maxGridDim * aspect));
    const rows = aspect >= 1 ? Math.max(44, Math.round(maxGridDim / aspect)) : maxGridDim;

    const field = evaluateHydrographicField(config, cols, rows, aspect, elapsedSec, ripples);
    const contours = extractWaterContours(field, width, height, config);

    ctx!.save();
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderContoursToCanvas(ctx!, width, height, contours, config, theme);
    ctx!.restore();
  }

  function pruneRipples(elapsedSec: number) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const age = elapsedSec - ripples[i].birthTime;
      if (age * ripples[i].decay > 4.5) {
        ripples.splice(i, 1);
      }
    }
  }

  function tick(now: number) {
    rafId = null;
    if (!isVisible || document.hidden || prefersReducedMotion() || !animate) {
      return;
    }
    const elapsedSec = (now - startTime) / 1000;
    pruneRipples(elapsedSec);
    renderFrame(elapsedSec);
    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId !== null || !animate || prefersReducedMotion() || !isVisible || document.hidden) {
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function renderStaticCalm() {
    ripples.length = 0;
    resize();
    renderFrame(0);
  }

  function addRipple(clientX: number, clientY: number, kind: 'click' | 'wake') {
    if (!interactive || prefersReducedMotion()) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const elapsedSec = (performance.now() - startTime) / 1000;

    if (kind === 'wake') {
      const now = performance.now();
      const distSq = (nx - lastPointerX) ** 2 + (ny - lastPointerY) ** 2;
      if (now - lastPointerTime < 45 || distSq < 0.00022) return;
      lastPointerTime = now;
      lastPointerX = nx;
      lastPointerY = ny;
    }

    if (ripples.length >= 14) {
      ripples.shift();
    }

    ripples.push({
      x: nx,
      y: ny,
      birthTime: elapsedSec,
      amplitude: kind === 'click' ? 0.92 : 0.42,
      wavelength: kind === 'click' ? 0.16 : 0.14,
      speed: kind === 'click' ? 0.42 : 0.36,
      decay: kind === 'click' ? 1.15 : 1.55,
      kind,
    });
  }

  if (interactive) {
    canvas.addEventListener('pointermove', (e: PointerEvent) => {
      addRipple(e.clientX, e.clientY, 'wake');
    }, { passive: true });

    canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      addRipple(e.clientX, e.clientY, 'click');
    }, { passive: true });
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion() || !animate) {
        renderFrame(0);
      }
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => {
      resize();
      if (prefersReducedMotion() || !animate) {
        renderFrame(0);
      }
    }, { passive: true });
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            if (prefersReducedMotion() || !animate) {
              renderFrame(0);
            } else {
              startLoop();
            }
          } else {
            stopLoop();
          }
        }
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else if (isVisible && animate && !prefersReducedMotion()) {
      startLoop();
    }
  });

  if (reducedMotionQuery) {
    reducedMotionQuery.addEventListener('change', () => {
      if (prefersReducedMotion()) {
        stopLoop();
        renderStaticCalm();
      } else if (animate && isVisible) {
        startTime = performance.now();
        startLoop();
      }
    });
  }

  resize();
  if (prefersReducedMotion() || !animate) {
    renderFrame(0);
  } else {
    startLoop();
  }

  return {
    reset() {
      ripples.length = 0;
      startTime = performance.now();
      if (prefersReducedMotion() || !animate) {
        renderFrame(0);
      }
    },
  };
}

function initPreHeroIsobath() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-isobath-prehero]');
  if (!canvas) return;

  const preHeroConfig: PatternConfig = {
    ...DEFAULT_CONFIG,
    seed: 'BUCHT-4082',
    mode: 'live',
    flowSpeed: 0.3,
    mouseInteraction: true,
    rippleStrength: 0.4,
    contourCount: 12,
    scale: 2.05,
    flowAngle: 18,
    anisotropy: 1.4,
    turbulence: 0.6,
    swellMix: 0.38,
    strokeWidth: 1.15,
    indexEvery: 5,
    indexWeight: 2.15,
    wobbleAmount: 0.0,
    wobbleFrequency: 1.1,
    smoothingPasses: 2,
    inkBreaks: 0.03,
    aspectRatio: 'free',
    showFrame: false,
  };

  const controller = createIsobathCanvasController({
    canvas,
    config: preHeroConfig,
    theme: 'light',
    interactive: true,
    animate: true,
    maxGridDim: 88,
  });

  const resetButtons = document.querySelectorAll<HTMLElement>('[data-isobath-reset]');
  resetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      controller?.reset();
    });
  });

  const skipTriggers = document.querySelectorAll<HTMLElement>('[data-isobath-skip]');
  skipTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      const target = document.getElementById('hero-dark');
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  });
}

function initDarkHeroIsobath() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-isobath-dark]');
  if (!canvas) return;

  const darkConfig: PatternConfig = {
    ...DEFAULT_CONFIG,
    seed: 'BUCHT-4082',
    mode: 'live',
    flowSpeed: 0.3,
    mouseInteraction: false,
    rippleStrength: 0.4,
    contourCount: 12,
    scale: 2.05,
    flowAngle: 18,
    anisotropy: 1.4,
    turbulence: 0.6,
    swellMix: 0.38,
    strokeWidth: 1.15,
    indexEvery: 5,
    indexWeight: 2.15,
    wobbleAmount: 0.0,
    wobbleFrequency: 1.1,
    smoothingPasses: 2,
    inkBreaks: 0.03,
    aspectRatio: 'free',
    showFrame: false,
  };

  createIsobathCanvasController({
    canvas,
    config: darkConfig,
    theme: 'dark',
    interactive: false,
    animate: true,
    maxGridDim: 76,
  });
}

function initHoverHeader() {
  const header = document.querySelector<HTMLElement>('[data-hover-header]');
  if (!header) return;

  const toggleBtn =
    header.querySelector<HTMLElement>('[data-hover-header-toggle]') ??
    header.querySelector<HTMLElement>('button');
  const supportsHover =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let isOpen = false;
  let isHoverOpen = false;
  let closeTimer: number | null = null;

  function syncAria() {
    const expanded = isOpen || isHoverOpen;
    header!.dataset.open = expanded ? 'true' : 'false';
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
  }

  function setOpen(next: boolean) {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    isOpen = next;
    header!.classList.toggle('is-open', next);
    if (!next) {
      isHoverOpen = false;
      header!.classList.remove('is-hover-open');
    }
    syncAria();
  }

  function setHoverOpen(next: boolean) {
    if (!supportsHover) return;
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    isHoverOpen = next;
    header!.classList.toggle('is-hover-open', next);
    syncAria();
  }

  if (supportsHover) {
    header.addEventListener('mouseenter', () => {
      setHoverOpen(true);
    });

    header.addEventListener('mouseleave', () => {
      closeTimer = window.setTimeout(() => setHoverOpen(false), 120);
    });

    header.addEventListener('focusin', (e: FocusEvent) => {
      if (e.target !== toggleBtn) {
        setHoverOpen(true);
      }
    });

    header.addEventListener('focusout', (e: FocusEvent) => {
      const related = e.relatedTarget as Node | null;
      if (!related || !header.contains(related)) {
        setHoverOpen(false);
      }
    });
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!isOpen);
    });
  }

  header.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setOpen(false);
    });
  });

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (isOpen || isHoverOpen)) {
      setOpen(false);
      toggleBtn?.focus();
    }
  });

  document.addEventListener('pointerdown', (e: PointerEvent) => {
    if ((isOpen || isHoverOpen) && !header.contains(e.target as Node)) {
      setOpen(false);
    }
  });

  const coordElements = document.querySelectorAll<HTMLElement>('[data-coords]');
  if (coordElements.length > 0) {
    let pendingCoords: { x: number; y: number } | null = null;
    let coordRaf: number | null = null;

    const flushCoords = () => {
      coordRaf = null;
      if (!pendingCoords) return;
      const xStr = String(Math.max(0, Math.min(9999, Math.round(pendingCoords.x)))).padStart(4, '0');
      const yStr = String(Math.max(0, Math.min(9999, Math.round(pendingCoords.y)))).padStart(4, '0');
      const text = `X: ${xStr} Y: ${yStr}`;
      coordElements.forEach((el) => {
        el.textContent = text;
      });
      pendingCoords = null;
    };

    window.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        pendingCoords = { x: e.clientX, y: e.clientY };
        if (coordRaf === null) {
          coordRaf = window.requestAnimationFrame(flushCoords);
        }
      },
      { passive: true }
    );
  }
}

function initScrollReveal() {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (targets.length === 0) return;

  const revealAll = () => {
    targets.forEach((el) => el.classList.add('is-visible'));
  };

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    revealAll();
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => observer.observe(el));

  if (reducedMotionQuery) {
    reducedMotionQuery.addEventListener('change', () => {
      if (prefersReducedMotion()) {
        observer.disconnect();
        revealAll();
      }
    });
  }
}

function initLegacyBulmaHelpers() {
  const burgers = document.querySelectorAll<HTMLElement>('.navbar-burger');
  burgers.forEach((burger) => {
    burger.addEventListener('click', () => {
      burger.classList.toggle('is-active');
      document.querySelectorAll('.navbar-menu').forEach((menu) => {
        menu.classList.toggle('is-active');
      });
    });
  });

  const win = window as unknown as { bulmaCarousel?: { attach: () => void } };
  if (win.bulmaCarousel && document.querySelectorAll('.carousel-item').length > 1) {
    win.bulmaCarousel.attach();
  }
}

function initCadCursor() {
  if (typeof window.matchMedia !== 'function') return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const page = document.querySelector<HTMLElement>('.ps-page, .cv-page:not(.cv-page--print)');
  if (!page) return;

  const cursor = document.createElement('div');
  cursor.className = 'ps-cad-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML =
    '<span class="ps-cad-cursor__cross">' +
    '<span class="ps-cad-cursor__h"></span>' +
    '<span class="ps-cad-cursor__v"></span>' +
    '<span class="ps-cad-cursor__box"></span>' +
    '</span>' +
    '<span class="ps-cad-cursor__text">' +
    '<span class="ps-cad-cursor__text-v"></span>' +
    '<span class="ps-cad-cursor__text-top"></span>' +
    '<span class="ps-cad-cursor__text-bottom"></span>' +
    '</span>' +
    '<span class="ps-cad-cursor__hand">' +
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M9 2V12.5L6.5 10L4.5 12L9.5 19.5H17.5L19 11.5L16.5 10.5V9.5L14 8.5V8L11.5 7.5V2H9Z" fill="#ffffff" fill-opacity="0.92" stroke="#ff5500" stroke-width="1.6" stroke-linejoin="miter"/>' +
    '<path d="M11.5 7.5V12M14 8.5V12M16.5 10.5V12.5" stroke="#ff5500" stroke-width="1.4" stroke-linecap="square"/>' +
    '</svg>' +
    '</span>';

  page.appendChild(cursor);
  page.classList.add('has-cad-cursor');

  const linkSelector = 'a, button, summary, [role="button"], select, [data-isobath-skip]';
  const textSelector =
    'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, code, input[type="text"], input[type="email"], textarea';

  document.addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') {
        cursor.classList.remove('is-active', 'is-link', 'is-text');
        return;
      }
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      cursor.classList.add('is-active');

      const el = e.target instanceof Element ? e.target : null;
      if (el && el.closest(linkSelector) !== null) {
        cursor.classList.add('is-link');
        cursor.classList.remove('is-text');
      } else if (el && el.closest(textSelector) !== null) {
        cursor.classList.add('is-text');
        cursor.classList.remove('is-link');
      } else {
        cursor.classList.remove('is-link', 'is-text');
      }
    },
    { passive: true }
  );

  const hideCursor = () => {
    cursor.classList.remove('is-active', 'is-link', 'is-text');
  };

  document.addEventListener('mouseleave', hideCursor);
  document.documentElement.addEventListener('pointerleave', hideCursor);
  window.addEventListener('blur', hideCursor);
}

function initProjectSlider() {
  const slider = document.querySelector<HTMLElement>('[data-proj-slider]');
  const track = slider?.querySelector<HTMLElement>('[data-slider-track]');
  if (!slider || !track) return;

  // Unwrap Automad <am-gallery> / .am-gallery items into direct .ps-proj-slider__slide children
  const galleries = track.querySelectorAll('am-gallery, .am-gallery');
  galleries.forEach((gallery) => {
    const items = Array.from(gallery.querySelectorAll('figure, img'));
    const parent = gallery.parentNode;
    if (!parent) return;

    const extracted = new Set<Element>();
    items.forEach((item) => {
      if (item.tagName === 'IMG' && item.closest('figure')) return;
      extracted.add(item);
    });

    extracted.forEach((item) => {
      const slide = document.createElement('div');
      slide.className = 'ps-proj-slider__slide';
      slide.appendChild(item);
      parent.insertBefore(slide, gallery);
    });
    gallery.remove();
  });

  const slides = Array.from(track.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
  const total = slides.length;
  const prevBtn = slider.querySelector<HTMLButtonElement>('[data-slider-prev]');
  const nextBtn = slider.querySelector<HTMLButtonElement>('[data-slider-next]');
  const dotsContainer = slider.querySelector<HTMLElement>('[data-slider-dots]');
  const counterEl = document.querySelector<HTMLElement>('[data-slider-counter]');

  const pad2 = (n: number) => String(n).padStart(2, '0');
  let activeIndex = 0;

  function updateUi(index: number) {
    activeIndex = Math.max(0, Math.min(Math.max(1, total) - 1, index));
    if (counterEl) {
      counterEl.textContent = `SLIDE ${pad2(activeIndex + 1)} / ${pad2(Math.max(1, total))}`;
    }
    if (dotsContainer) {
      const dots = dotsContainer.querySelectorAll<HTMLButtonElement>('button');
      dots.forEach((dot, i) => {
        const isActive = i === activeIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    }
    if (prevBtn) prevBtn.disabled = total <= 1 || activeIndex <= 0;
    if (nextBtn) nextBtn.disabled = total <= 1 || activeIndex >= total - 1;
  }

  function goToSlide(index: number) {
    if (total <= 1) return;
    const clamped = Math.max(0, Math.min(total - 1, index));
    const width = track!.clientWidth;
    track!.scrollTo({
      left: clamped * width,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
    updateUi(clamped);
  }

  if (total <= 1) {
    if (prevBtn) prevBtn.hidden = true;
    if (nextBtn) nextBtn.hidden = true;
    if (dotsContainer) dotsContainer.hidden = true;
    updateUi(0);
    return;
  }

  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'ps-proj-slider__dot';
      dot.setAttribute('aria-label', `Slide ${i + 1}`);
      dot.addEventListener('click', () => goToSlide(i));
      dotsContainer.appendChild(dot);
    });
  }

  prevBtn?.addEventListener('click', () => goToSlide(activeIndex - 1));
  nextBtn?.addEventListener('click', () => goToSlide(activeIndex + 1));

  slider.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(activeIndex + 1);
    }
  });

  let scrollRaf: number | null = null;
  track.addEventListener(
    'scroll',
    () => {
      if (scrollRaf !== null) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = null;
        const w = track.clientWidth || 1;
        const idx = Math.round(track.scrollLeft / w);
        updateUi(idx);
      });
    },
    { passive: true }
  );

  updateUi(0);
}

function initProjectInfoDialog() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-proj-info-dialog]');
  if (!dialog) return;

  const openButtons = document.querySelectorAll<HTMLElement>('[data-proj-info-open]');
  const closeButtons = document.querySelectorAll<HTMLElement>('[data-proj-info-close]');

  function setExpanded(expanded: boolean) {
    openButtons.forEach((btn) => {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
  }

  function closeDialog(restoreFocus = false) {
    if (!dialog!.open) return;
    dialog!.close();
    setExpanded(false);
    if (restoreFocus) {
      openButtons[0]?.focus();
    }
  }

  openButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dialog.open) {
        closeDialog(false);
      } else {
        dialog.show();
        setExpanded(true);
      }
    });
  });

  closeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDialog(true);
    });
  });

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && dialog.open) {
      closeDialog(true);
    }
  });

  document.addEventListener('pointerdown', (e: PointerEvent) => {
    if (!dialog.open) return;
    const target = e.target as Element | null;
    if (!target) return;
    if (!dialog.contains(target) && !target.closest('[data-proj-info-open]')) {
      closeDialog(false);
    }
  });
}

function bootstrap() {
  initPreHeroIsobath();
  initDarkHeroIsobath();
  initHoverHeader();
  initScrollReveal();
  initCadCursor();
  initProjectSlider();
  initProjectInfoDialog();
  initLegacyBulmaHelpers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
