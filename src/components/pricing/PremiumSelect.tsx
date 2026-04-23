'use client';

/**
 * PremiumSelect
 * ---------------------------------------------------------------
 * Luxury glassmorphism dropdown aligned with the AMC price header
 * design language (see DESIGN.md → Canonical Token Registry).
 *
 * Visual layering follows the same recipe as the header toolbar &
 * CurrencySelector:
 *   • Trigger — gradient glass pill (145deg warm ivory), soft champagne
 *     border, inset highlight + subtle drop.
 *   • Panel   — portaled glass surface with `blur(18px) saturate(1.45)`,
 *     top highlight shimmer strip, plum/champagne border, floating
 *     dropdown shadow from `tokens.shadow.dropdown`.
 *   • Options — glass hover with plum tint, active state shows a
 *     champagne→plum gradient pill and a check mark (same rhythm as
 *     the doctor selection cards / ViewToggle).
 *
 * Accessibility
 *   • Trigger is a `button` with `aria-haspopup="listbox"`,
 *     `aria-expanded` and `aria-controls` wired to the panel.
 *   • Panel is `role="listbox"`, options are `role="option"`.
 *   • Full keyboard support: ↑/↓ traversal, Home/End, Enter/Space to
 *     select, Escape to close (focus returns to trigger).
 *   • `prefers-reduced-motion` is honoured via framer-motion's
 *     `useReducedMotion`.
 *
 * The component is SSR-safe: the portal only renders on the client
 * once `document` is available.
 */

import {
    memo,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { color, radius, shadow, typography } from './tokens';

/* ── Types ────────────────────────────────────────────────────────── */

export interface PremiumSelectOption {
    readonly key: string;
    readonly label: string;
    readonly description?: string;
}

export interface PremiumSelectProps {
    /** Currently selected option key, or `null` when the "all" sentinel is active. */
    value: string | null;
    /** Option list (does **not** include the "all" sentinel — that is supplied via `allOptionLabel`). */
    options: readonly PremiumSelectOption[];
    /** Called with the new key or `null` when the "all" sentinel is selected. */
    onChange: (nextKey: string | null) => void;
    /** Label announced to assistive tech (e.g. "Category"). */
    ariaLabel: string;
    /** Copy displayed when `value === null` (e.g. "All categories"). Also used as the first option entry that clears the selection. */
    allOptionLabel: string;
    /** Optional leading icon for the trigger. */
    leadingIcon?: React.ReactNode;
    /** Optional width override (Tailwind arbitrary value, e.g. `sm:min-w-[11rem]`). */
    className?: string;
    /** Optional testing id forwarded to the trigger. */
    dataTestId?: string;
    /** When true, disables opening and applies a muted style. */
    disabled?: boolean;
    /** Optional extra class applied to the portaled panel (e.g. max-height tweaks). */
    panelClassName?: string;
}

/* ── Constants ────────────────────────────────────────────────────── */

const PANEL_GAP_PX = 8;
const PANEL_MIN_WIDTH_PX = 208;
const PANEL_MAX_HEIGHT_PX = 320;
const VIEWPORT_PADDING_PX = 8;

const springEase = [0.22, 0.61, 0.36, 1] as const;

/* ── Styles ───────────────────────────────────────────────────────── */

const triggerBaseStyle: React.CSSProperties = {
    background: 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(245,237,228,0.60) 100%)',
    border: '1px solid rgba(174,145,157,0.18)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.60), 0 2px 8px -4px rgba(63,33,46,0.06)',
    color: color.textHeading,
    fontFamily: typography.fontFamily.display,
};

const triggerActiveStyle: React.CSSProperties = {
    background: 'linear-gradient(145deg,rgba(255,253,250,0.92) 0%,rgba(245,237,228,0.78) 100%)',
    border: '1px solid rgba(119,82,98,0.28)',
    boxShadow:
        'inset 0 1px 0 rgba(255,255,255,0.70), 0 6px 18px -6px rgba(63,33,46,0.18), 0 0 0 3px rgba(119,82,98,0.10)',
};

const panelStyle: React.CSSProperties = {
    background: 'linear-gradient(145deg,rgba(255,253,250,0.92) 0%,rgba(246,240,236,0.86) 100%)',
    backdropFilter: 'blur(18px) saturate(1.45) brightness(1.02)',
    WebkitBackdropFilter: 'blur(18px) saturate(1.45) brightness(1.02)',
    border: '1px solid rgba(174,145,157,0.22)',
    boxShadow: shadow.dropdown,
    borderRadius: radius.md,
};

/* ── Component ────────────────────────────────────────────────────── */

function PremiumSelectImpl({
    value,
    options,
    onChange,
    ariaLabel,
    allOptionLabel,
    leadingIcon,
    className,
    dataTestId,
    disabled = false,
    panelClassName,
}: PremiumSelectProps) {
    const reactId = useId();
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const reduceMotion = useReducedMotion();

    const [isOpen, setIsOpen] = useState(false);
    const [focusIndex, setFocusIndex] = useState<number>(-1);
    const [panelLayout, setPanelLayout] = useState<{
        top: number;
        left: number;
        width: number;
        maxHeight: number;
        openUp: boolean;
        isMobileViewport: boolean;
    } | null>(null);

    /** Flat option list including the "All" sentinel at index 0. */
    const flatOptions = useMemo<readonly PremiumSelectOption[]>(
        () => [{ key: '', label: allOptionLabel }, ...options],
        [allOptionLabel, options]
    );

    const selectedIndex = useMemo(() => {
        if (value == null || value === '') return 0;
        const idx = flatOptions.findIndex((o) => o.key === value);
        return idx === -1 ? 0 : idx;
    }, [value, flatOptions]);

    const selectedLabel = flatOptions[selectedIndex]?.label ?? allOptionLabel;
    const hasSelection = selectedIndex > 0;

    /* ── Layout (portal positioning) ──────────────────────────────── */

    const recomputeLayout = useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger) return;
        const rect = trigger.getBoundingClientRect();
        const visualViewport = window.visualViewport;
        const viewportLeft = visualViewport?.offsetLeft ?? 0;
        const viewportTop = visualViewport?.offsetTop ?? 0;
        const viewportWidth = visualViewport?.width ?? window.innerWidth;
        const viewportHeight = visualViewport?.height ?? window.innerHeight;
        const viewportRight = viewportLeft + viewportWidth;
        const viewportBottom = viewportTop + viewportHeight;
        const isMobileViewport = viewportWidth < 640;
        const desiredHeight = Math.min(PANEL_MAX_HEIGHT_PX, flatOptions.length * 44 + 16);
        const availableBelow = Math.max(
            96,
            viewportBottom - rect.bottom - PANEL_GAP_PX - VIEWPORT_PADDING_PX
        );
        const availableAbove = Math.max(
            96,
            rect.top - viewportTop - PANEL_GAP_PX - VIEWPORT_PADDING_PX
        );
        const openUp =
            availableBelow < Math.min(desiredHeight, 180) && availableAbove > availableBelow;
        const maxHeight = Math.max(
            96,
            Math.min(PANEL_MAX_HEIGHT_PX, openUp ? availableAbove : availableBelow)
        );
        const panelHeight = Math.min(desiredHeight, maxHeight);
        const scrollX = isMobileViewport ? window.scrollX : 0;
        const scrollY = isMobileViewport ? window.scrollY : 0;

        const minPanelWidth = isMobileViewport ? rect.width : PANEL_MIN_WIDTH_PX;
        const width = Math.min(
            Math.max(rect.width, minPanelWidth),
            viewportWidth - VIEWPORT_PADDING_PX * 2
        );
        const triggerCenterX = rect.left + rect.width / 2;
        const idealLeft = isMobileViewport ? rect.left : triggerCenterX - width / 2;
        const left = Math.min(
            Math.max(viewportLeft + VIEWPORT_PADDING_PX, idealLeft),
            viewportRight - width - VIEWPORT_PADDING_PX
        );
        const rawTop = openUp ? rect.top - panelHeight - PANEL_GAP_PX : rect.bottom + PANEL_GAP_PX;
        const top = Math.max(
            viewportTop + VIEWPORT_PADDING_PX,
            Math.min(rawTop, viewportBottom - panelHeight - VIEWPORT_PADDING_PX)
        );

        setPanelLayout({
            top: top + scrollY,
            left: left + scrollX,
            width,
            maxHeight,
            openUp,
            isMobileViewport,
        });
    }, [flatOptions.length]);

    useLayoutEffect(() => {
        if (!isOpen) return;
        recomputeLayout();
    }, [isOpen, recomputeLayout]);

    useEffect(() => {
        if (!isOpen) return;
        const onScrollOrResize = () => recomputeLayout();
        window.addEventListener('resize', onScrollOrResize);
        window.addEventListener('scroll', onScrollOrResize, { passive: true });
        return () => {
            window.removeEventListener('resize', onScrollOrResize);
            window.removeEventListener('scroll', onScrollOrResize);
        };
    }, [isOpen, recomputeLayout]);

    /* ── Outside click / Escape ───────────────────────────────────── */

    useEffect(() => {
        if (!isOpen) return;
        const onPointer = (event: PointerEvent) => {
            const t = event.target as Node | null;
            if (!t) return;
            if (triggerRef.current?.contains(t)) return;
            if (panelRef.current?.contains(t)) return;
            setIsOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener('pointerdown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen]);

    /* ── Focus the active option when panel opens ─────────────────── */

    useEffect(() => {
        if (!isOpen) {
            setFocusIndex(-1);
            return;
        }
        setFocusIndex(selectedIndex);
    }, [isOpen, selectedIndex]);

    useEffect(() => {
        if (!isOpen || focusIndex < 0) return;
        const el = optionRefs.current[focusIndex];
        if (el) el.focus();
    }, [isOpen, focusIndex]);

    /* ── Handlers ─────────────────────────────────────────────────── */

    const commitSelection = useCallback(
        (index: number) => {
            const opt = flatOptions[index];
            if (!opt) return;
            onChange(opt.key === '' ? null : opt.key);
            setIsOpen(false);
            requestAnimationFrame(() => triggerRef.current?.focus());
        },
        [flatOptions, onChange]
    );

    const onTriggerKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLButtonElement>) => {
            if (disabled) return;
            switch (event.key) {
                case 'ArrowDown':
                case 'ArrowUp':
                case 'Enter':
                case ' ':
                    event.preventDefault();
                    setIsOpen(true);
                    break;
                default:
                    break;
            }
        },
        [disabled]
    );

    const onOptionKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
            switch (event.key) {
                case 'ArrowDown':
                    event.preventDefault();
                    setFocusIndex((i) => Math.min(flatOptions.length - 1, (i < 0 ? index : i) + 1));
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    setFocusIndex((i) => Math.max(0, (i < 0 ? index : i) - 1));
                    break;
                case 'Home':
                    event.preventDefault();
                    setFocusIndex(0);
                    break;
                case 'End':
                    event.preventDefault();
                    setFocusIndex(flatOptions.length - 1);
                    break;
                case 'Enter':
                case ' ':
                    event.preventDefault();
                    commitSelection(index);
                    break;
                case 'Tab':
                    setIsOpen(false);
                    break;
                default:
                    break;
            }
        },
        [commitSelection, flatOptions.length]
    );

    /* ── Render ───────────────────────────────────────────────────── */

    const panelId = `${reactId}-listbox`;
    const labelId = `${reactId}-label`;

    const trigger = (
        <button
            ref={triggerRef}
            type="button"
            id={`${reactId}-trigger`}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-labelledby={labelId}
            aria-label={ariaLabel}
            aria-disabled={disabled || undefined}
            disabled={disabled}
            data-testid={dataTestId}
            data-open={isOpen || undefined}
            data-has-selection={hasSelection || undefined}
            onClick={() => !disabled && setIsOpen((v) => !v)}
            onKeyDown={onTriggerKeyDown}
            className={[
                'group/ps relative inline-flex h-10 w-full min-w-0 items-center gap-2 rounded-full px-4 text-[12px] font-semibold uppercase tracking-[0.12em] outline-none transition-all duration-200 ease-[cubic-bezier(0.22,0.61,0.36,1)] focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]',
                disabled
                    ? 'cursor-not-allowed opacity-60'
                    : 'cursor-pointer hover:brightness-[1.03]',
                className ?? '',
            ].join(' ')}
            style={isOpen ? { ...triggerBaseStyle, ...triggerActiveStyle } : triggerBaseStyle}
        >
            <span id={labelId} className="relative flex min-w-0 flex-1 items-center gap-1.5">
                {leadingIcon ? (
                    <span
                        aria-hidden
                        className="flex h-4 w-4 shrink-0 items-center justify-center text-[color:var(--ph-plum-deep,#775262)]"
                        style={{ color: color.plumDeep }}
                    >
                        {leadingIcon}
                    </span>
                ) : null}
                <span
                    className={[
                        'min-w-0 truncate text-left',
                        hasSelection ? '' : 'opacity-85',
                    ].join(' ')}
                    style={{ color: hasSelection ? color.plumDarker : color.textLabel }}
                >
                    {selectedLabel}
                </span>
            </span>

            <ChevronDown
                aria-hidden
                className={[
                    'h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,0.61,0.36,1)]',
                    isOpen ? 'rotate-180' : 'rotate-0',
                ].join(' ')}
                style={{ color: isOpen ? color.plumDeep : color.plumSoft }}
            />

            {/* Active selection dot — a gentle champagne glow, mirrors the FilterSummary pills */}
            {hasSelection && !isOpen ? (
                <span
                    aria-hidden
                    className="pointer-events-none absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full"
                    style={{
                        background:
                            'radial-gradient(circle at 30% 30%,#CEA378 0%,#B8845A 60%,rgba(184,132,90,0) 100%)',
                        boxShadow: '0 0 6px rgba(206,163,120,0.55)',
                    }}
                />
            ) : null}
        </button>
    );

    const panel =
        typeof document !== 'undefined' && isOpen && panelLayout
            ? createPortal(
                  <AnimatePresence>
                      <motion.div
                          ref={panelRef}
                          key="premium-select-panel"
                          initial={
                              reduceMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: panelLayout.openUp ? 6 : -6, scale: 0.98 }
                          }
                          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                          exit={
                              reduceMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: panelLayout.openUp ? 6 : -6, scale: 0.98 }
                          }
                          transition={{ duration: reduceMotion ? 0.12 : 0.22, ease: springEase }}
                          id={panelId}
                          role="listbox"
                          aria-label={ariaLabel}
                          aria-activedescendant={
                              focusIndex >= 0 ? `${reactId}-option-${focusIndex}` : undefined
                          }
                          className={[
                              panelLayout.isMobileViewport ? 'absolute' : 'fixed',
                              'z-[400] overflow-hidden',
                              panelClassName ?? '',
                          ].join(' ')}
                          style={{
                              ...panelStyle,
                              top: panelLayout.top,
                              left: panelLayout.left,
                              width: panelLayout.width,
                              maxWidth: `calc(100vw - ${VIEWPORT_PADDING_PX * 2}px)`,
                          }}
                      >
                          {/* Glass shimmer highlight strip */}
                          <div
                              aria-hidden
                              className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
                              style={{
                                  background:
                                      'linear-gradient(90deg,transparent 0%,rgba(206,163,120,0.45) 30%,rgba(255,253,250,0.70) 50%,rgba(206,163,120,0.45) 70%,transparent 100%)',
                              }}
                          />

                          <div
                              className="overflow-y-auto p-1.5"
                              role="presentation"
                              style={{
                                  maxHeight: panelLayout.maxHeight,
                                  scrollbarWidth: 'thin',
                                  scrollbarColor: 'rgba(174,145,157,0.35) transparent',
                              }}
                          >
                              {flatOptions.map((option, index) => {
                                  const isActive = index === selectedIndex;
                                  const isFocused = index === focusIndex;
                                  return (
                                      <button
                                          key={option.key || '__all__'}
                                          ref={(el) => {
                                              optionRefs.current[index] = el;
                                          }}
                                          type="button"
                                          role="option"
                                          id={`${reactId}-option-${index}`}
                                          aria-selected={isActive}
                                          tabIndex={isFocused ? 0 : -1}
                                          data-active={isActive || undefined}
                                          data-focused={isFocused || undefined}
                                          onMouseEnter={() => setFocusIndex(index)}
                                          onFocus={() => setFocusIndex(index)}
                                          onClick={() => commitSelection(index)}
                                          onKeyDown={(e) => onOptionKeyDown(e, index)}
                                          className="group/po relative flex w-full items-center gap-2.5 rounded-[0.85rem] px-3 py-2 text-left text-[12px] font-semibold tracking-[0.02em] outline-none transition-all duration-150 ease-[cubic-bezier(0.22,0.61,0.36,1)] focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.28)]"
                                          style={{
                                              color: isActive ? '#FFFDFA' : color.textHeading,
                                              fontFamily: typography.fontFamily.display,
                                              background: isActive
                                                  ? 'linear-gradient(135deg,#775262 0%,#5B3B4A 100%)'
                                                  : isFocused
                                                    ? 'linear-gradient(135deg,rgba(206,163,120,0.14) 0%,rgba(119,82,98,0.10) 100%)'
                                                    : 'transparent',
                                              boxShadow: isActive
                                                  ? '0 6px 16px -6px rgba(63,33,46,0.30), inset 0 1px 0 rgba(255,255,255,0.15)'
                                                  : 'none',
                                          }}
                                      >
                                          <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                                              {isActive ? (
                                                  <Check
                                                      aria-hidden
                                                      className="h-3.5 w-3.5"
                                                      style={{ color: '#FFFDFA' }}
                                                  />
                                              ) : (
                                                  <span
                                                      aria-hidden
                                                      className="h-1.5 w-1.5 rounded-full transition-opacity duration-150"
                                                      style={{
                                                          background: color.plumSoft,
                                                          opacity: isFocused ? 0.7 : 0.25,
                                                      }}
                                                  />
                                              )}
                                          </span>
                                          <span className="min-w-0 flex-1 truncate">
                                              {option.label}
                                          </span>
                                          {option.description ? (
                                              <span
                                                  className="ml-2 shrink-0 truncate text-[10px] font-normal tracking-[0.08em]"
                                                  style={{
                                                      color: isActive
                                                          ? 'rgba(255,253,250,0.80)'
                                                          : color.textLabel,
                                                  }}
                                              >
                                                  {option.description}
                                              </span>
                                          ) : null}
                                      </button>
                                  );
                              })}
                          </div>

                          {/* Bottom separator shimmer */}
                          <div
                              aria-hidden
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px]"
                              style={{
                                  background:
                                      'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.25) 35%,rgba(119,82,98,0.22) 50%,rgba(174,145,157,0.25) 65%,transparent 100%)',
                              }}
                          />
                      </motion.div>
                  </AnimatePresence>,
                  document.body
              )
            : null;

    return (
        <>
            {trigger}
            {panel}
        </>
    );
}

export const PremiumSelect = memo(PremiumSelectImpl);
PremiumSelect.displayName = 'PremiumSelect';

export default PremiumSelect;
