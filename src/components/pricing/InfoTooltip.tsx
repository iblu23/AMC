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
        (event: KeyboardEvent<HTMLButtonElement>) => {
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
        const handle = (event: MouseEvent) => {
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

    return (
        <span
            ref={wrapperRef}
            className={`relative inline-flex items-center gap-1 align-middle ${className ?? ''}`}
            data-testid="amc-info-tooltip"
        >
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
                onClick={(event) => {
                    event.stopPropagation();
                    if (disabled) return;
                    setOpen((prev) => !prev);
                }}
                disabled={disabled}
                className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)] hover:bg-[rgba(119,82,98,0.12)]"
                style={{
                    color: color.plumSoft,
                    background: 'rgba(255,253,250,0.72)',
                    border: `1px solid ${color.borderPlum}`,
                }}
            >
                <Info style={{ width: iconSize, height: iconSize }} aria-hidden />
            </button>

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

            {open && !disabled && (
                <span
                    role="tooltip"
                    id={tooltipId}
                    className="absolute z-40 pointer-events-none whitespace-normal rounded-xl px-3 py-2 text-[12px] leading-snug shadow-lg"
                    style={{
                        ...alignmentStyle,
                        ...verticalStyle,
                        maxWidth,
                        width: 'max-content',
                        color: '#FFFDFA',
                        background:
                            'linear-gradient(135deg,rgba(63,33,46,0.96) 0%,rgba(91,59,74,0.96) 100%)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        boxShadow:
                            '0 12px 32px -12px rgba(63,33,46,0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
                        borderRadius: radius.md,
                        fontFamily: typography.fontFamily.display,
                        letterSpacing: '0.005em',
                    }}
                >
                    {content}
                </span>
            )}
        </span>
    );
}

export const InfoTooltip = memo(InfoTooltipImpl);
InfoTooltip.displayName = 'InfoTooltip';

export default InfoTooltip;
