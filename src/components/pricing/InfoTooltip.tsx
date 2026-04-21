'use client';

/**
 * InfoTooltip
 * ---------------------------------------------------------------
 * Lightweight, accessible info affix used to surface contextual
 * microcopy (e.g. "Cena zależy od zakresu zabiegu") next to a
 * pricing figure.
 *
 * Interaction model:
 *   • Trigger is a `<button type="button">` with an `i` icon.
 *   • Opens on pointer hover **and** keyboard focus.
 *   • `Escape` closes an open tooltip.
 *   • The tooltip content is linked via `aria-describedby` so
 *     assistive tech announces it automatically when the trigger
 *     receives focus.
 *   • Touch: a tap toggles visibility; a second tap outside closes.
 *
 * Deliberately framework-free (no Radix / Floating UI dependency):
 *   – simple CSS positioning with `position: absolute` inside a
 *     relative wrapper
 *   – collision handling via `align="start" | "center" | "end"`
 *     hints supplied by the caller
 *
 * The component renders inline (flow text) so it can sit directly
 * after the price without disrupting the lockup rhythm.
 */

import {
    memo,
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
} from 'react';
import { Info } from 'lucide-react';
import { color, radius, typography } from './tokens';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface InfoTooltipProps {
    /** Tooltip body copy (string or composed node). */
    content: ReactNode;
    /** Accessible trigger label (for screen readers). */
    ariaLabel: string;
    /** Visible affix next to the icon (e.g. "Informacja"). Optional. */
    affix?: string;
    /** Width constraint in rem for the balloon; default 18rem. */
    maxWidth?: string;
    /** Horizontal alignment of the balloon relative to the trigger. */
    align?: 'start' | 'center' | 'end';
    /** Vertical placement. */
    placement?: 'top' | 'bottom';
    /** Icon size in px. */
    iconSize?: number;
    /** Disable interaction (renders a static icon only). */
    disabled?: boolean;
    /**
     * Trigger element type. Use `span` when embedding inside another
     * interactive element to avoid invalid nested button markup.
     */
    triggerAs?: 'button' | 'span';
    className?: string;
    id?: string;
}

/* ── Component ────────────────────────────────────────────────────── */

function InfoTooltipImpl({
    content,
    ariaLabel,
    affix,
    maxWidth = '18rem',
    align = 'center',
    placement = 'top',
    iconSize = 12,
    disabled = false,
    triggerAs = 'button',
    className,
    id,
}: InfoTooltipProps) {
    const reactId = useId();
    const tooltipId = id ?? `amc-info-tooltip-${reactId}`;
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLSpanElement>(null);

    const openTooltip = useCallback(() => {
        if (disabled) return;
        setOpen(true);
    }, [disabled]);

    const closeTooltip = useCallback(() => setOpen(false), []);

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLElement>) => {
            if (event.key === 'Escape' && open) {
                event.preventDefault();
                setOpen(false);
            }
        },
        [open]
    );

    /* Close on outside click (touch) */
    useEffect(() => {
        if (!open) return;
        const handle = (event: Event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        window.addEventListener('click', handle);
        return () => window.removeEventListener('click', handle);
    }, [open]);

    /* Positioning */
    const alignmentStyle: React.CSSProperties = (() => {
        switch (align) {
            case 'start':
                return { left: 0 };
            case 'end':
                return { right: 0 };
            case 'center':
            default:
                return { left: '50%', transform: 'translateX(-50%)' };
        }
    })();

    const verticalStyle: React.CSSProperties =
        placement === 'top' ? { bottom: 'calc(100% + 8px)' } : { top: 'calc(100% + 8px)' };

    const triggerClassName =
        'inline-flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]';

    const triggerStyle: React.CSSProperties = {
        color: open ? color.plumDeep : color.plumSoft,
        background: 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(245,237,228,0.62) 100%)',
        backdropFilter: 'blur(12px) saturate(1.35)',
        WebkitBackdropFilter: 'blur(12px) saturate(1.35)',
        border: '1px solid rgba(206,163,120,0.28)',
        boxShadow: open
            ? 'inset 0 1px 0 rgba(255,255,255,0.75), 0 4px 12px -6px rgba(63,33,46,0.24)'
            : 'inset 0 1px 0 rgba(255,255,255,0.68), 0 2px 8px -5px rgba(63,33,46,0.18)',
    };

    const handleClick = useCallback(
        (event: ReactMouseEvent<HTMLElement>) => {
            event.stopPropagation();
            if (disabled) return;
            setOpen((prev) => !prev);
        },
        [disabled]
    );

    return (
        <span
            ref={wrapperRef}
            className={`relative inline-flex items-center gap-1 align-middle ${className ?? ''}`}
            data-testid="amc-info-tooltip"
        >
            {triggerAs === 'button' ? (
                <button
                    type="button"
                    aria-label={ariaLabel}
                    aria-describedby={open ? tooltipId : undefined}
                    aria-expanded={open}
                    onMouseEnter={openTooltip}
                    onMouseLeave={closeTooltip}
                    onFocus={openTooltip}
                    onBlur={closeTooltip}
                    onKeyDown={handleKeyDown}
                    onClick={handleClick}
                    disabled={disabled}
                    className={triggerClassName}
                    style={triggerStyle}
                >
                    <Info style={{ width: iconSize, height: iconSize }} aria-hidden />
                </button>
            ) : (
                <span
                    role="button"
                    tabIndex={disabled ? -1 : 0}
                    aria-disabled={disabled}
                    aria-label={ariaLabel}
                    aria-describedby={open ? tooltipId : undefined}
                    aria-expanded={open}
                    onMouseEnter={openTooltip}
                    onMouseLeave={closeTooltip}
                    onFocus={openTooltip}
                    onBlur={closeTooltip}
                    onKeyDown={handleKeyDown}
                    onClick={handleClick}
                    className={triggerClassName}
                    style={triggerStyle}
                >
                    <Info style={{ width: iconSize, height: iconSize }} aria-hidden />
                </span>
            )}

            {affix && (
                <span
                    className="text-[10.5px] font-semibold uppercase tracking-[0.14em]"
                    style={{
                        color: color.textMuted,
                        fontFamily: typography.fontFamily.display,
                    }}
                >
                    {affix}
                </span>
            )}

            {!disabled && (
                <span
                    role="tooltip"
                    id={tooltipId}
                    aria-hidden={!open}
                    className={`absolute z-40 pointer-events-none whitespace-normal rounded-xl px-3 py-2 text-[12px] leading-snug transition-all duration-200 ease-in-out ${
                        open
                            ? 'opacity-100 translate-y-0'
                            : placement === 'top'
                              ? 'opacity-0 translate-y-1'
                              : 'opacity-0 -translate-y-1'
                    }`}
                    style={{
                        ...alignmentStyle,
                        ...verticalStyle,
                        maxWidth,
                        width: 'max-content',
                        color: 'rgba(255,253,250,0.98)',
                        background:
                            'linear-gradient(135deg,rgba(46,25,43,0.78) 0%,rgba(63,33,46,0.74) 48%,rgba(91,59,74,0.78) 100%)',
                        backdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                        WebkitBackdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                        border: '1px solid rgba(206,163,120,0.24)',
                        boxShadow:
                            '0 10px 28px -14px rgba(46,25,43,0.46), 0 2px 12px -6px rgba(46,25,43,0.30), inset 0 1px 0 rgba(255,255,255,0.18)',
                        borderRadius: radius.md,
                        fontFamily: typography.fontFamily.display,
                        letterSpacing: '0.01em',
                        textWrap: 'pretty',
                    }}
                >
                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-x-2 top-0 h-px rounded-full"
                        style={{
                            background:
                                'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.34) 20%,rgba(255,255,255,0.52) 50%,rgba(255,255,255,0.34) 80%,transparent 100%)',
                        }}
                    />
                    {content}
                </span>
            )}
        </span>
    );
}

export const InfoTooltip = memo(InfoTooltipImpl);
InfoTooltip.displayName = 'InfoTooltip';

export default InfoTooltip;
