'use client';

/**
 * DoctorFilter
 *
 * Space-efficient, collapsible replacement for the previously full-width
 * horizontal doctor selection strip.
 *
 * Interaction model:
 *   1. A low-profile trigger row (always visible) exposes the current
 *      selection and toggles a collapsible panel.
 *   2. The collapsible panel hosts the existing `DoctorSelectionCards`
 *      grid — keeping avatars, names and specializations intact.
 *   3. The trigger row shows the selected name (and avatar when available).
 *
 * Responsibilities (UI + state orchestration only — filtering algorithm
 * remains in `UnifiedPriceList`):
 *   • Tracks the expanded/collapsed visibility state of the panel.
 *   • Persists that visibility across navigations via `sessionStorage`.
 *   • Drives reactive filtering by forwarding `onSelect` upward.
 *   • Drives doctor selection without mutating parent filter logic.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ChevronDownIcon } from './PriceListIcons';
import { color, glass, radius, shadow, transition, typography } from './tokens';
import type { PricingDoctor } from '@/services/api';

const DoctorSelectionCards = dynamic(() => import('./DoctorSelectionCards'), {
    loading: () => (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {Array.from({ length: 8 }, (_, index) => (
                <div
                    key={`doctor-filter-skeleton-${index}`}
                    className="h-[132px] rounded-2xl border border-[rgba(174,145,157,0.14)] bg-[linear-gradient(145deg,rgba(255,253,250,0.55)_0%,rgba(245,237,228,0.35)_100%)]"
                    aria-hidden
                />
            ))}
        </div>
    ),
});

/* ── Constants ────────────────────────────────────────────────────── */

const DOCTOR_FILTER_EXPANDED_STORAGE_KEY = 'amc-pricelist-doctor-filter-expanded';

/** Mascot used in the price-list header trigger when no doctor photo is shown (`public/Kwiatek.png`). */
const DOCTOR_FILTER_HEADER_ICON_SRC = '/Kwiatek.png';

/* ── Props ────────────────────────────────────────────────────────── */

export interface DoctorFilterProps {
    doctors: PricingDoctor[];
    selectedDoctorId: number | null;
    onSelect: (doctorId: number | null) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    /**
     * When provided, overrides the default sessionStorage key — useful for
     * mounting multiple instances (e.g. a test harness) without collisions.
     */
    storageKey?: string;
    /**
     * Initial expansion state used before hydration completes. Defaults to
     * `false` to maintain the space-efficient default posture.
     */
    defaultExpanded?: boolean;
}

/* ── Persistence helpers ─────────────────────────────────────────── */

function readPersistedExpanded(storageKey: string, fallback: boolean): boolean {
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = window.sessionStorage.getItem(storageKey);
        if (raw === 'true') return true;
        if (raw === 'false') return false;
    } catch {
        /* sessionStorage disabled / unavailable — stay with fallback. */
    }
    return fallback;
}

function writePersistedExpanded(storageKey: string, value: boolean): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(storageKey, String(value));
    } catch {
        /* Ignore quota / private-mode failures. */
    }
}

/* ── Trigger row ─────────────────────────────────────────────────── */

function DoctorFilterTrigger({
    expanded,
    onToggle,
    selectedDoctor,
    panelId,
    t,
}: {
    expanded: boolean;
    onToggle: () => void;
    selectedDoctor: PricingDoctor | null;
    panelId: string;
    t: DoctorFilterProps['t'];
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
            data-testid="doctor-filter-trigger"
            className="group relative flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)]"
        >
            {/* Outer glow layer */}
            <div
                className="absolute -inset-0.5 rounded-xl blur-md opacity-30 group-hover:opacity-45 transition-opacity duration-300"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(206,163,120,0.6) 0%, rgba(119,82,98,0.5) 50%, rgba(174,145,157,0.6) 100%)',
                }}
                aria-hidden
            />

            {/* Main glass container */}
            <div
                className="absolute inset-0 rounded-xl"
                style={{
                    background:
                        'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(252,248,242,0.65) 50%,rgba(250,245,238,0.58) 100%)',
                    backdropFilter: glass.blur,
                    WebkitBackdropFilter: glass.blur,
                    border: '1px solid rgba(206,163,120,0.22)',
                    borderRadius: radius.sm,
                    boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.7), 0 4px 16px -4px rgba(63,33,46,0.08), 0 2px 6px -2px rgba(119,82,98,0.06)',
                    transition: transition.normal,
                }}
            >
                {/* Inner shimmer highlight */}
                <div
                    className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden"
                    aria-hidden
                >
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(105deg, transparent 40%, rgba(206,163,120,0.12) 50%, rgba(255,255,255,0.35) 55%, rgba(206,163,120,0.12) 60%, transparent 70%)',
                            backgroundSize: '200% 100%',
                            animation: 'shimmer 6s ease-in-out infinite',
                        }}
                    />
                </div>

                {/* Bottom gradient line */}
                <div
                    className="absolute bottom-0 left-4 right-4 h-px rounded-full"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(206,163,120,0.45) 20%, rgba(174,145,157,0.35) 50%, rgba(206,163,120,0.45) 80%, transparent 100%)',
                    }}
                    aria-hidden
                />
            </div>

            {/* Content wrapper */}
            <span className="relative z-10 flex min-w-0 items-center gap-3">
                {selectedDoctor?.image_url ? (
                    <span
                        className="flex h-9 w-9 items-center justify-center rounded-full overflow-hidden shrink-0"
                        style={{
                            background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                            boxShadow: shadow.avatar,
                        }}
                        aria-hidden
                    >
                        <Image
                            src={selectedDoctor.image_url}
                            alt=""
                            width={36}
                            height={36}
                            className="h-full w-full object-cover"
                        />
                    </span>
                ) : (
                    <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center bg-transparent"
                        aria-hidden
                    >
                        <Image
                            src={DOCTOR_FILTER_HEADER_ICON_SRC}
                            alt=""
                            width={40}
                            height={40}
                            className="h-9 w-auto max-h-9 object-contain object-center"
                            sizes="40px"
                        />
                    </span>
                )}
                <span className="flex min-w-0 flex-col justify-center">
                    <span className="inline-flex flex-wrap items-center gap-2">
                        {/* Decorative left accent dot */}
                        <span
                            className="flex-shrink-0 w-1.5 h-1.5 rounded-full"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(206,163,120,0.9) 0%, rgba(119,82,98,0.9) 100%)',
                                boxShadow: '0 0 6px rgba(206,163,120,0.4)',
                            }}
                            aria-hidden
                        />
                        <span
                            style={{
                                fontSize: '0.8125rem',
                                fontWeight: 700,
                                lineHeight: 1.3,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase' as const,
                                fontFamily: typography.fontFamily.display,
                                color: color.plumDeep,
                            }}
                        >
                            {t('pricing.filterByDoctor', 'Filter by doctor')}
                        </span>
                        {/* Decorative right accent dot */}
                        <span
                            className="flex-shrink-0 w-1.5 h-1.5 rounded-full"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(119,82,98,0.9) 0%, rgba(206,163,120,0.9) 100%)',
                                boxShadow: '0 0 6px rgba(119,82,98,0.3)',
                            }}
                            aria-hidden
                        />
                        <span
                            style={{
                                fontSize: '0.625rem',
                                fontWeight: 600,
                                lineHeight: 1.3,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase' as const,
                                fontFamily: typography.fontFamily.display,
                                color: 'rgba(91,59,74,0.82)',
                            }}
                        >
                            {t(
                                'pricing.doctorFilterHint',
                                'Press to view all AMC doctors'
                            )}
                        </span>
                    </span>
                    {selectedDoctor && (
                        <span
                            className="truncate"
                            style={{
                                ...typography.doctorName,
                                fontFamily: typography.fontFamily.display,
                                color: color.plumDarker,
                            }}
                        >
                            {selectedDoctor.name}
                        </span>
                    )}
                </span>
            </span>
            <span
                className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full shrink-0 transition-transform duration-300 ease-out"
                style={{
                    color: color.plumDeep,
                    transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
                aria-hidden
            >
                <ChevronDownIcon className="h-4 w-4" />
            </span>
        </button>
    );
}

/* ── Main component ──────────────────────────────────────────────── */

export default function DoctorFilter({
    doctors,
    selectedDoctorId,
    onSelect,
    t,
    storageKey = DOCTOR_FILTER_EXPANDED_STORAGE_KEY,
    defaultExpanded = false,
}: DoctorFilterProps) {
    const reactId = useId();
    const panelId = `amc-doctor-filter-panel-${reactId}`;

    const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
    const hydratedRef = useRef(false);

    /* Hydrate visibility state from sessionStorage on mount. */
    useEffect(() => {
        const persisted = readPersistedExpanded(storageKey, defaultExpanded);
        setExpanded(persisted);
        hydratedRef.current = true;
    }, [storageKey, defaultExpanded]);

    /* Persist visibility state on every user-driven change. */
    useEffect(() => {
        if (!hydratedRef.current) return;
        writePersistedExpanded(storageKey, expanded);
    }, [expanded, storageKey]);

    const selectedDoctor = useMemo(
        () => doctors.find((doctor) => doctor.id === selectedDoctorId) ?? null,
        [doctors, selectedDoctorId]
    );

    /* Deduplicate doctors by name — keep the first occurrence per name. */
    const uniqueDoctors = useMemo(() => {
        const seen = new Set<string>();
        return doctors.filter((doctor) => {
            const key = doctor.name.trim().toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }, [doctors]);

    const handleToggle = useCallback(() => {
        setExpanded((prev) => !prev);
    }, []);

    const handleSelectDoctor = useCallback(
        (doctorId: number | null) => {
            onSelect(doctorId);
        },
        [onSelect]
    );

    return (
        <div className="w-full" data-testid="doctor-filter">
            {/* ─── Trigger row ─── */}
            <DoctorFilterTrigger
                expanded={expanded}
                onToggle={handleToggle}
                selectedDoctor={selectedDoctor}
                panelId={panelId}
                t={t}
            />

            {/* ─── Collapsible panel ─── */}
            {expanded && (
                <div id={panelId} className="overflow-hidden animate-[amcDoctorFilterReveal_200ms_ease-out]">
                        <div
                            className="mt-3 rounded-xl p-3 sm:p-4"
                            style={{
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.5) 0%,rgba(245,237,228,0.35) 100%)',
                                backdropFilter: glass.blur,
                                WebkitBackdropFilter: glass.blur,
                                border: '1px solid rgba(174,145,157,0.15)',
                                boxShadow:
                                    'inset 0 1px 0 rgba(255,255,255,0.45), 0 2px 8px -4px rgba(63,33,46,0.04)',
                            }}
                        >
                            {/* Doctor grid (avatars + specializations retained, deduplicated) */}
                            <DoctorSelectionCards
                                doctors={uniqueDoctors}
                                selectedDoctorId={selectedDoctorId}
                                onSelect={handleSelectDoctor}
                                t={t}
                            />
                        </div>
                </div>
            )}
            <style>{`
                @keyframes shimmer {
                    0%, 100% { background-position: 200% 0; }
                    50% { background-position: -200% 0; }
                }
            `}</style>
        </div>
    );
}

