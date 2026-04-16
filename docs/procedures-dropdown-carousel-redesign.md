# Procedures Section Redesign: Dropdown Carousel Pattern

This document provides a production-ready, dependency-free reference implementation for procedure cards with a dropdown-triggered carousel.

## 1) Design Tokens

Use these tokens as the baseline across desktop/mobile and LTR/RTL layouts.

    :root {
      color-scheme: light;

      /* Colors */
      --proc-bg: #fdfbf8;
      --proc-surface: rgba(255, 253, 250, 0.88);
      --proc-surface-strong: rgba(255, 253, 250, 0.96);
      --proc-border: rgba(119, 82, 98, 0.28);
      --proc-text: #311b27;
      --proc-text-muted: rgba(49, 27, 39, 0.78);
      --proc-accent: #775262;
      --proc-accent-soft: rgba(119, 82, 98, 0.14);
      --proc-focus: #5b3b4a;

      /* Typography */
      --proc-font-family: "Josefin Sans", "Proxima Nova", system-ui, -apple-system, "Segoe UI", sans-serif;
      --proc-fs-100: clamp(0.84rem, 0.55vw + 0.7rem, 0.95rem);
      --proc-fs-200: clamp(0.93rem, 0.7vw + 0.75rem, 1.08rem);
      --proc-fs-300: clamp(1rem, 0.95vw + 0.8rem, 1.28rem);

      /* Spacing (4px/8px grid) */
      --proc-space-1: 0.25rem;
      --proc-space-2: 0.5rem;
      --proc-space-3: 0.75rem;
      --proc-space-4: 1rem;
      --proc-space-5: 1.25rem;
      --proc-space-6: 1.5rem;

      /* Radius */
      --proc-radius-sm: 0.75rem;
      --proc-radius-md: 1rem;
      --proc-radius-lg: 1.5rem;

      /* Breakpoints */
      --bp-sm: 480px;
      --bp-md: 768px;
      --bp-lg: 1200px;

      /* Motion */
      --proc-ease: cubic-bezier(0.22, 0.61, 0.36, 1);
      --proc-duration-fast: 180ms;
      --proc-duration-base: 260ms;
    }

## 2) Complete HTML Example (Progressive Enhancement)

This pattern works without JavaScript using native details/summary fallback. JavaScript upgrades behavior for keyboard, focus, and swipe.

    <section class="proc-dropdown" data-proc-carousel>
      <header class="proc-header">
        <h2>Procedures</h2>
        <p>Choose a category and browse concise, step-focused procedure cards.</p>
      </header>

      <details class="proc-details" open>
        <summary
          class="proc-trigger"
          id="proc-trigger"
          aria-expanded="true"
          aria-controls="proc-panel"
        >
          <span data-proc-selected-label>Face Procedures</span>
          <span aria-hidden="true" class="proc-chevron">▾</span>
        </summary>

        <div id="proc-panel" class="proc-panel" role="region" aria-label="Procedure carousel panel">
          <div class="proc-categories" role="listbox" aria-label="Procedure categories">
            <button type="button" role="option" aria-selected="true" class="is-active" data-group="face">Face</button>
            <button type="button" role="option" aria-selected="false" data-group="body">Body</button>
            <button type="button" role="option" aria-selected="false" data-group="breast">Breast</button>
          </div>

          <div
            class="proc-carousel"
            role="region"
            aria-roledescription="carousel"
            aria-label="Procedure cards"
            tabindex="0"
            data-proc-viewport
          >
            <div class="proc-track" data-proc-track>
              <article class="proc-slide" data-group-id="face" role="group" aria-roledescription="slide" aria-label="1 of 4">
                <button class="proc-card" type="button" aria-label="Open Rhinoplasty details">
                  <img src="/images/procedures/default.png" width="640" height="400" loading="lazy" alt="" />
                  <div class="proc-card-body">
                    <h3>Rhinoplasty</h3>
                    <p>Refined contour adjustments tailored to facial balance.</p>
                    <ul>
                      <li>Consultation mapping</li>
                      <li>Surgical planning</li>
                      <li>Recovery follow-up</li>
                    </ul>
                  </div>
                </button>
              </article>

              <article class="proc-slide" data-group-id="face" role="group" aria-roledescription="slide" aria-label="2 of 4">
                <button class="proc-card" type="button" aria-label="Open Facelift details">
                  <img src="/images/procedures/default.png" width="640" height="400" loading="lazy" alt="" />
                  <div class="proc-card-body">
                    <h3>Facelift</h3>
                    <p>Comprehensive lifting focused on natural structural harmony.</p>
                    <ul>
                      <li>Tissue assessment</li>
                      <li>Technique selection</li>
                      <li>Aftercare schedule</li>
                    </ul>
                  </div>
                </button>
              </article>
            </div>
          </div>

          <div class="proc-dots" role="tablist" aria-label="Carousel pagination" data-proc-dots></div>
        </div>
      </details>
    </section>

## 3) Complete CSS Example (CSS-only Fallback Included)

    .proc-dropdown {
      font-family: var(--proc-font-family);
      background: linear-gradient(160deg, var(--proc-surface), rgba(248, 240, 232, 0.9));
      border: 1px solid var(--proc-border);
      border-radius: var(--proc-radius-lg);
      padding: var(--proc-space-4);
      box-shadow: 0 14px 32px rgba(45, 30, 40, 0.11);
    }

    .proc-header h2 {
      margin: 0;
      color: var(--proc-text);
      font-size: var(--proc-fs-300);
      line-height: 1.28;
    }

    .proc-header p {
      margin: var(--proc-space-2) 0 var(--proc-space-4);
      color: var(--proc-text-muted);
      font-size: var(--proc-fs-100);
      line-height: 1.45;
    }

    .proc-trigger {
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 2.75rem;
      border: 1px solid var(--proc-border);
      border-radius: var(--proc-radius-sm);
      background: var(--proc-surface);
      color: var(--proc-text);
      padding: 0.65rem 0.8rem;
      cursor: pointer;
      font-weight: 600;
    }

    .proc-trigger::-webkit-details-marker {
      display: none;
    }

    .proc-details[open] .proc-chevron {
      transform: rotate(180deg);
    }

    .proc-chevron {
      transition: transform var(--proc-duration-base) var(--proc-ease);
    }

    .proc-panel {
      margin-top: var(--proc-space-3);
      border: 1px solid var(--proc-border);
      border-radius: var(--proc-radius-md);
      background: var(--proc-surface-strong);
      padding: var(--proc-space-3);
    }

    .proc-categories {
      display: flex;
      flex-wrap: wrap;
      gap: var(--proc-space-2);
      margin-bottom: var(--proc-space-3);
    }

    .proc-categories button {
      border: 1px solid var(--proc-border);
      border-radius: 999px;
      background: var(--proc-surface);
      color: var(--proc-text);
      padding: 0.4rem 0.65rem;
      font-size: var(--proc-fs-100);
      line-height: 1.2;
    }

    .proc-categories button[aria-selected="true"] {
      background: var(--proc-accent-soft);
      border-color: var(--proc-accent);
    }

    .proc-carousel {
      overflow: hidden;
      border-radius: var(--proc-radius-sm);
      touch-action: pan-y;
    }

    .proc-track {
      --slides-per-view: 1;
      display: flex;
      transform: translate3d(0, 0, 0);
      transition: transform var(--proc-duration-base) var(--proc-ease);
      will-change: transform;
    }

    .proc-slide {
      flex: 0 0 calc(100% / var(--slides-per-view));
      min-width: calc(100% / var(--slides-per-view));
      padding-inline: calc(var(--proc-space-2) / 2);
      box-sizing: border-box;
    }

    .proc-card {
      width: 100%;
      min-height: 22rem;
      border: 1px solid var(--proc-border);
      border-radius: var(--proc-radius-md);
      background: var(--proc-surface);
      color: var(--proc-text);
      display: grid;
      grid-template-rows: auto 1fr;
      text-align: start;
      overflow: hidden;
    }

    .proc-card img {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      display: block;
      background: rgba(119, 82, 98, 0.1);
    }

    .proc-card-body {
      padding: var(--proc-space-3);
      display: grid;
      gap: var(--proc-space-2);
      align-content: start;
    }

    .proc-card-body h3 {
      margin: 0;
      font-size: var(--proc-fs-200);
      line-height: 1.3;
    }

    .proc-card-body p {
      margin: 0;
      font-size: var(--proc-fs-100);
      color: var(--proc-text-muted);
      min-height: 3.8em;
      line-height: 1.45;
    }

    .proc-card-body ul {
      margin: 0;
      padding-left: 1rem;
      display: grid;
      gap: var(--proc-space-1);
      font-size: var(--proc-fs-100);
      line-height: 1.35;
    }

    .proc-dots {
      display: flex;
      justify-content: center;
      gap: 0.45rem;
      margin-top: var(--proc-space-3);
    }

    .proc-dots button {
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 999px;
      border: 1px solid var(--proc-border);
      background: rgba(119, 82, 98, 0.2);
    }

    .proc-dots button[aria-selected="true"] {
      background: var(--proc-accent);
      transform: scale(1.1);
    }

    .proc-trigger:focus-visible,
    .proc-categories button:focus-visible,
    .proc-card:focus-visible,
    .proc-dots button:focus-visible,
    .proc-carousel:focus-visible {
      outline: 2px solid var(--proc-focus);
      outline-offset: 2px;
    }

    @media (min-width: 768px) {
      .proc-track {
        --slides-per-view: 2;
      }
    }

    @media (min-width: 1200px) {
      .proc-track {
        --slides-per-view: 3;
      }
    }

    [dir="rtl"] .proc-card {
      text-align: right;
    }

    @media (prefers-reduced-motion: reduce) {
      .proc-track,
      .proc-chevron {
        transition: none !important;
      }
    }

## 4) Lightweight Vanilla JavaScript Initializer

This script upgrades the fallback with swipe, keyboard navigation, focus restoration, aria-expanded sync, and dots.

    <script>
      (function initProcedureCarousel() {
        const root = document.querySelector('[data-proc-carousel]');
        if (!root) return;

        const details = root.querySelector('.proc-details');
        const summary = root.querySelector('.proc-trigger');
        const panel = root.querySelector('#proc-panel');
        const selectedLabel = root.querySelector('[data-proc-selected-label]');
        const options = Array.from(root.querySelectorAll('.proc-categories [role="option"]'));
        const viewport = root.querySelector('[data-proc-viewport]');
        const track = root.querySelector('[data-proc-track]');
        const dotsWrap = root.querySelector('[data-proc-dots]');

        if (!details || !summary || !panel || !viewport || !track || options.length === 0) return;

        let groupKey = options.find((btn) => btn.getAttribute('aria-selected') === 'true')?.dataset.group || options[0].dataset.group;
        let index = 0;
        let slidesPerView = 1;
        let pointerStartX = null;

        const getDir = () => getComputedStyle(root).direction === 'rtl' ? 'rtl' : 'ltr';

        const syncSlidesPerView = () => {
          const width = window.innerWidth;
          slidesPerView = width >= 1200 ? 3 : width >= 768 ? 2 : 1;
          track.style.setProperty('--slides-per-view', String(slidesPerView));
        };

        const getVisibleSlides = () => Array.from(track.children).filter((slide) => slide.dataset.groupId === groupKey);

        const renderDots = (count) => {
          dotsWrap.innerHTML = '';
          for (let i = 0; i < count; i += 1) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.role = 'tab';
            dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
            dot.setAttribute('aria-selected', i === index ? 'true' : 'false');
            dot.addEventListener('click', () => {
              index = i;
              update();
            });
            dotsWrap.appendChild(dot);
          }
        };

        const update = () => {
          const slides = getVisibleSlides();
          const max = Math.max(0, slides.length - slidesPerView);
          index = Math.max(0, Math.min(index, max));

          Array.from(track.children).forEach((slide) => {
            slide.hidden = slide.dataset.groupId !== groupKey;
          });

          track.style.transform = `translate3d(calc((100% / ${slidesPerView}) * -${index}), 0, 0)`;
          renderDots(max + 1);
        };

        const moveNext = () => {
          index += 1;
          update();
        };

        const movePrev = () => {
          index -= 1;
          update();
        };

        options.forEach((button) => {
          button.addEventListener('click', () => {
            groupKey = button.dataset.group;
            index = 0;
            options.forEach((el) => el.setAttribute('aria-selected', String(el === button)));
            selectedLabel.textContent = button.textContent || 'Select category';
            update();
          });
        });

        details.addEventListener('toggle', () => {
          summary.setAttribute('aria-expanded', String(details.open));
          if (details.open) {
            requestAnimationFrame(() => viewport.focus());
          }
        });

        window.addEventListener('pointerdown', (event) => {
          if (!details.open) return;
          const target = event.target;
          if (!root.contains(target)) {
            details.open = false;
            summary.focus();
          }
        });

        viewport.addEventListener('keydown', (event) => {
          const isRtl = getDir() === 'rtl';
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            isRtl ? movePrev() : moveNext();
          }
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            isRtl ? moveNext() : movePrev();
          }
          if (event.key === 'Home') {
            event.preventDefault();
            index = 0;
            update();
          }
          if (event.key === 'End') {
            event.preventDefault();
            const max = Math.max(0, getVisibleSlides().length - slidesPerView);
            index = max;
            update();
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            details.open = false;
            summary.focus();
          }
        });

        viewport.addEventListener('pointerdown', (event) => {
          pointerStartX = event.clientX;
        });

        viewport.addEventListener('pointerup', (event) => {
          if (pointerStartX === null) return;
          const delta = event.clientX - pointerStartX;
          pointerStartX = null;
          if (Math.abs(delta) < 35) return;
          const isRtl = getDir() === 'rtl';
          if (delta > 0) {
            isRtl ? moveNext() : movePrev();
          } else {
            isRtl ? movePrev() : moveNext();
          }
        });

        syncSlidesPerView();
        update();
        window.addEventListener('resize', () => {
          syncSlidesPerView();
          update();
        });
      })();
    </script>

## 5) Reusable Component API

    interface ProcedureCarouselItem {
      id: string;
      categoryKey: string;
      subCategoryKey: string | null;
      itemKey: string;
      title: string;
      description: string;
      image?: string;
      steps: string[];
    }

    interface ProcedureCarouselGroup {
      key: string;
      label: string;
      description?: string;
      items: ProcedureCarouselItem[];
    }

    interface ProcedureDropdownCarouselProps {
      groups: ProcedureCarouselGroup[];
      onSelectItem: (categoryKey: string, subCategoryKey: string | null, itemKey: string) => void;
      dir?: 'ltr' | 'rtl' | 'auto';
      ariaLabel?: string;
    }

## 6) Framework Integration Guidance

- React and Next.js:
  Keep the data shape stable and memoize groups.
  Keep carousel index local state and preserve list keys to avoid layout shifts.
  Ensure server-rendered container dimensions match client to avoid hydration movement.

- Vue:
  Use computed for selected group and max index.
  Use watch on viewport width to sync slidesPerView and clamp index.

- Svelte:
  Store group/index state in writable stores.
  Use onMount for keyboard and pointer listeners, and cleanup on destroy.

- Angular:
  Encapsulate as a standalone component with @Input groups and @Output select.
  Use Renderer2 for event listeners if strict SSR support is needed.

## 7) Cross-Browser Testing Steps

Desktop:

1. Open in Firefox (Windows/macOS): verify dropdown alignment, keyboard navigation, and focus ring visibility.
2. Open in Chrome (Windows/macOS): verify touch simulation, dots, and no horizontal overflow.
3. Open in Safari (macOS): verify details/summary behavior, sticky focus restoration, and transition smoothness.

Mobile:

1. iOS Safari: test swipe threshold, tap targets at 44px minimum, and ESC equivalent (close via outside tap).
2. Android Chrome: verify one-slide viewport, no accidental vertical scroll lock, and card image lazy loading.
3. Firefox Android (if available): verify pagination and no clipping in RTL mode.

## 8) QA Checklist

Layout and stability:

- Card height stable before and after image load.
- No CLS when opening dropdown or switching category.
- Carousel controls remain aligned at all breakpoints.

Accessibility:

- Trigger has aria-expanded and aria-controls.
- Category selector exposes role listbox with role option and aria-selected.
- Carousel region has aria-roledescription carousel and labeled slides.
- Arrow keys, Home, End, Escape are fully functional.
- Focus returns to trigger after close.
- Contrast ratio meets WCAG AA minimum (prefer AAA target).

Interaction:

- Swipe threshold avoids accidental slide changes.
- Dot indicators sync with current index.
- RTL arrows and swipe directions are logically inverted and correct.
- Reduced-motion mode disables animated transitions.

Performance:

- Images use loading lazy and fixed dimensions/aspect-ratio.
- No external libraries required.
- DOM remains lean (only visible group slides active when possible).

## 9) Edge Cases

- Empty category list: render disabled trigger and explanatory text.
- Group with fewer slides than slidesPerView: hide or disable next/prev.
- Runtime language switch: preserve item selection if category exists; otherwise reset safely.
- Very long titles/descriptions: clamp text and preserve card height.
- Keyboard-only user opens panel and tabs through controls without trap dead-ends.
