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
 *   2. The collapsible panel hosts a search field plus the existing
 *      `DoctorSelectionCards` grid — keeping avatars, names and
 *      specializations intact as required.
 *   3. When a doctor is active, a removable "Lekarz: [Name] ✕" chip is
 *      always rendered in the primary viewport so the user retains
 *      context regardless of whether the panel is expanded.
 *
 * Responsibilities (UI + state orchestration only — filtering algorithm
 * remains in `UnifiedPriceList`):
 *   • Tracks the expanded/collapsed visibility state of the panel.
 *   • Persists that visibility across navigations via `sessionStorage`.
 *   • Drives reactive filtering by forwarding `onSelect` upward.
 *   • Owns the local search-term state used to narrow the doctor list
 *     inside the expanded panel (does not mutate parent filter logic).
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Search, User, X } from 'lucide-react';
import DoctorSelectionCards from './DoctorSelectionCards';
import { color, radius, shadow, transition, typography } from './tokens';
import type { PricingDoctor } from '@/services/api';

/* ── Constants ────────────────────────────────────────────────────── */

const DOCTOR_FILTER_EXPANDED_STORAGE_KEY = 'amc-pricelist-doctor-filter-expanded';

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

/* ── Selected doctor chip ─────────────────────────────────────────── */

function DoctorSelectionChip({
    doctor,
    onRemove,
    t,
}: {
    doctor: PricingDoctor;
    onRemove: () => void;
    t: DoctorFilterProps['t'];
}) {
    const specialization = doctor.specialization ?? doctor.title ?? '';
    const chipLabel = t('pricing.doctorChipLabel', 'Lekarz');

    return (
        <motion.span
            layout
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={transition.spring}
            className="inline-flex max-w-full items-center gap-2 rounded-full py-1 pl-1 pr-1"
            style={{
                background: color.activePillBg,
                border: `1px solid ${color.activePillBorder}`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
            }}
            data-testid="doctor-filter-chip"
        >
            <span
                className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full shrink-0"
                style={{
                    background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                    boxShadow: shadow.avatar,
                }}
                aria-hidden
            >
                {doctor.image_url ? (
                    <Image
                        src={doctor.image_url}
                        alt=""
                        width={32}
                        height={32}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <User className="h-4 w-4" style={{ color: color.plumDeep }} />
                )}
            </span>

            <span className="flex min-w-0 flex-col leading-tight">
                <span
                    className="truncate"
                    style={{
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: color.textLabel,
                        fontFamily: typography.fontFamily.display,
                    }}
                >
                    {chipLabel}
                </span>
                <span
                    className="truncate"
                    style={{
                        ...typography.doctorName,
                        fontFamily: typography.fontFamily.display,
                        color: color.plumDarker,
                    }}
                    title={doctor.name}
                >
                    {doctor.name}
                </span>
                {specialization && (
                    <span
                        className="truncate"
                        style={{
                            ...typography.doctorSpec,
                            fontFamily: typography.fontFamily.display,
                            color: color.plumLight,
                        }}
                        title={specialization}
                    >
                        {specialization}
                    </span>
                )}
            </span>

            <button
                type="button"
                onClick={onRemove}
                aria-label={t(
                    'pricing.removeDoctorFilter',
                    'Remove doctor filter for {doctorName}'
                )
                    .toString()
                    .replace('{doctorName}', doctor.name)}
                className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)] hover:bg-[rgba(119,82,98,0.14)]"
                style={{ color: color.plumDeep }}
            >
                <X className="h-3.5 w-3.5" />
            </button>
        </motion.span>
    );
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
    const statusLabel = selectedDoctor
        ? selectedDoctor.name
        : t('pricing.allDoctors', 'All doctors');

    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
            data-testid="doctor-filter-trigger"
            className="group flex w-full items-center justify-between gap-3 rounded-full px-3.5 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)] hover:bg-[rgba(174,145,157,0.08)]"
            style={{
                background:
                    'linear-gradient(145deg,rgba(255,253,250,0.82) 0%,rgba(245,237,228,0.68) 100%)',
                border: `1px solid ${color.borderPlumStrong}`,
                borderRadius: radius.full,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.72)',
                transition: transition.normal,
            }}
        >
            <span className="flex min-w-0 items-center gap-3">
                <span
                    className="flex h-9 w-9 items-center justify-center rounded-full overflow-hidden shrink-0"
                    style={{
                        background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                        boxShadow: shadow.avatar,
                    }}
                    aria-hidden
                >
                    {selectedDoctor?.image_url ? (
                        <Image
                            src={selectedDoctor.image_url}
                            alt=""
                            width={36}
                            height={36}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <User className="h-4 w-4" style={{ color: color.plumDeep }} />
                    )}
                </span>
                <span className="flex min-w-0 flex-col">
                    <span
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.display,
                            color: color.textLabel,
                        }}
                    >
                        {t('pricing.filterByDoctor', 'Filter by doctor')}
                    </span>
                    <span
                        className="truncate"
                        style={{
                            ...typography.doctorName,
                            fontFamily: typography.fontFamily.display,
                            color: color.plumDarker,
                        }}
                    >
                        {statusLabel}
                    </span>
                </span>
            </span>
            <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={transition.spring}
                className="flex h-7 w-7 items-center justify-center rounded-full shrink-0"
                style={{ color: color.plumDeep }}
                aria-hidden
            >
                <ChevronDown className="h-4 w-4" />
            </motion.span>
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
    const [searchTerm, setSearchTerm] = useState('');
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

    const filteredDoctors = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        if (!query) return doctors;
        return doctors.filter((doctor) => {
            const name = doctor.name.toLowerCase();
            const specialization = (doctor.specialization ?? doctor.title ?? '').toLowerCase();
            return name.includes(query) || specialization.includes(query);
        });
    }, [doctors, searchTerm]);

    const handleToggle = useCallback(() => {
        setExpanded((prev) => !prev);
    }, []);

    const handleClearSelection = useCallback(() => {
        onSelect(null);
    }, [onSelect]);

    const handleSelectDoctor = useCallback(
        (doctorId: number | null) => {
            onSelect(doctorId);
        },
        [onSelect]
    );

    return (
        <div className="w-full" data-testid="doctor-filter">
            {/* ─── Active-selection chip (primary viewport) ─── */}
            <AnimatePresence initial={false}>
                {selectedDoctor && (
                    <motion.div
                        key="doctor-filter-chip-row"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={transition.expandCollapse}
                        className="overflow-hidden"
                    >
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            <DoctorSelectionChip
                                doctor={selectedDoctor}
                                onRemove={handleClearSelection}
                                t={t}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ─── Trigger row ─── */}
            <DoctorFilterTrigger
                expanded={expanded}
                onToggle={handleToggle}
                selectedDoctor={selectedDoctor}
                panelId={panelId}
                t={t}
            />

            {/* ─── Collapsible panel ─── */}
            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        id={panelId}
                        key="doctor-filter-panel"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={transition.expandCollapse}
                        className="overflow-hidden"
                    >
                        <div className="mt-3 space-y-3">
                            {/* Search field */}
                            <label className="relative block">
                                <span className="sr-only">
                                    {t('pricing.searchDoctor', 'Search doctor')}
                                </span>
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                                    style={{ color: color.plumSoft }}
                                    aria-hidden
                                />
                                <input
                                    type="text"
                                    inputMode="search"
                                    autoComplete="off"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder={t(
                                        'pricing.searchDoctorPlaceholder',
                                        'Search by name or specialization'
                                    )}
                                    className="w-full rounded-full py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[rgba(119,82,98,0.30)]"
                                    style={{
                                        background: 'rgba(255,253,250,0.9)',
                                        border: `1px solid ${color.borderPlum}`,
                                        color: color.textPrimary,
                                        fontFamily: typography.fontFamily.display,
                                    }}
                                />
                            </label>

                            {/* Doctor grid (avatars + specializations retained) */}
                            {filteredDoctors.length > 0 ? (
                                <DoctorSelectionCards
                                    doctors={filteredDoctors}
                                    selectedDoctorId={selectedDoctorId}
                                    onSelect={handleSelectDoctor}
                                    t={t}
                                />
                            ) : (
                                <p
                                    role="status"
                                    className="py-4 text-center"
                                    style={{
                                        ...typography.subtitle,
                                        fontFamily: typography.fontFamily.display,
                                        color: color.textMuted,
                                    }}
                                >
                                    {t(
                                        'pricing.noDoctorsFound',
                                        'No doctors match your search.'
                                    )}
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
