'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { StaffMember } from '../_lib/types';

interface DoctorSelectorProps {
    /** Pre-fetched staff data from server. If empty, client will fetch. */
    initialStaff?: StaffMember[];
    onSelect: (staffId: string, staff: StaffMember | undefined) => void;
    selectedStaffId: string;
}

const EXTERNAL_BOOKING_URL = 'https://www.znanylekarz.pl/placowki/amc-art-medical-center';

const DOCTOR_BOOKING_URLS: Array<{ match: string; url: string }> = [
    {
        match: 'piotr krajewski',
        url: 'https://www.znanylekarz.pl/piotr-krajewski-3/chirurg-onkologiczny-chirurg-plastyczny/gorzow-wielkopolski',
    },
    {
        match: 'kaja kaczynska',
        url: 'https://www.znanylekarz.pl/kaja-kaczynska/chirurg-plastyczny/gorzow-wielkopolski',
    },
];

function getExternalBookingUrl(staffName: string): string {
    const normalized = normalizeStaffName(staffName);
    const match = DOCTOR_BOOKING_URLS.find((entry) => normalized.includes(entry.match));
    return match ? match.url : EXTERNAL_BOOKING_URL;
}
const ARTUR_RECEPTION_MESSAGE =
    'Konsultacje z dr n. med. Arturem Śliwińskim są możliwe do rezerwacji poprzez recepcję Art Medical Center';

function normalizeStaffName(name: string): string {
    return name
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function requiresReceptionBooking(staffName: string): boolean {
    return normalizeStaffName(staffName).includes('artur sliwinski');
}

export function DoctorSelector({
    initialStaff,
    onSelect,
    selectedStaffId,
}: DoctorSelectorProps) {
    const { t } = useTranslation();
    // Server-fetched data eliminates loading flicker
    const [availableStaff, setAvailableStaff] = useState<StaffMember[]>(initialStaff ?? []);
    // Only show loading if initial data was empty (fallback to client fetch)
    const needsClientFetch = !initialStaff || initialStaff.length === 0;
    const [loadingStaff, setLoadingStaff] = useState(needsClientFetch);

    useEffect(() => {
        if (!needsClientFetch) return;

        const fetchAvailableStaff = async () => {
            try {
                const res = await fetch('/api/staff/available?doctors_only=true', {
                    headers: { 'Accept': 'application/json' },
                });
                if (res.ok) {
                    const json = await res.json() as { success: boolean; data?: StaffMember[] };
                    setAvailableStaff(json.data ?? []);
                }
            } finally {
                setLoadingStaff(false);
            }
        };

        fetchAvailableStaff();
    }, [needsClientFetch]);

    return (
        // CSS-optimized entrance animation (replaces motion.div)
        // GPU-accelerated with translate3d and will-change
        <div
            className="animate-fade-in-up"
            style={{
                animationDelay: '0ms',
                animationDuration: '280ms',
                animationFillMode: 'both',
                animationTimingFunction: 'ease-out',
                transform: 'translate3d(0, 0, 0)',
                willChange: 'opacity, transform',
            }}
        >
            <ul
                className="space-y-3 list-none p-0 m-0"
                aria-label={t(
                    'consultation.specialist.listAriaLabel',
                    'Lista dostępnych specjalistów'
                )}
            >
                {loadingStaff ? (
                    <div className="flex justify-center py-12" role="status" aria-label={t('consultation.specialist.loading', 'Loading specialists...')}>
                        <div className="h-4 w-full max-w-md rounded-2xl bg-white/30 animate-pulse border border-white/20" />
                    </div>
                ) : availableStaff.length === 0 ? (
                    <p className="text-[hsl(var(--error,0_84%_60%))] text-sm tracking-wide">
                        {t(
                            'consultation.specialist.noAvailable',
                            'Brak dostępnych specjalistów. Prosimy spróbować później.'
                        )}
                    </p>
                ) : (
                    availableStaff.map((staffMember) => {
                        const isSelected = selectedStaffId === String(staffMember.id);

                        return (
                            <li key={staffMember.id}>
                                <button
                                    type="button"
                                    aria-pressed={isSelected}
                                    aria-label={t(
                                        'consultation.specialist.selectDoctorAria',
                                        { doctor: staffMember.name }
                                    )}
                                    onClick={() => onSelect(String(staffMember.id), staffMember)}
                                    className={`
                                        w-full relative group text-left
                                        rounded-[2rem] border border-[rgba(206,163,120,0.18)]
                                        bg-[linear-gradient(160deg,rgba(255,253,250,0.92)_0%,rgba(252,248,242,0.86)_45%,rgba(250,245,238,0.82)_100%)]
                                        backdrop-blur-xl saturate-[1.2]
                                        hover:border-beige-richest/65
                                        hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_12px_34px_rgba(var(--beige-richest-rgb),0.18)]
                                        hover:-translate-y-1
                                        transition-all duration-200 ease-in-out
                                        overflow-hidden
                                        contain: paint
                                        ${isSelected ? 'border-beige-richest/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_14px_36px_rgba(var(--beige-richest-rgb),0.22)] -translate-y-1' : ''}
                                    `}
                                >
                                    <div
                                        aria-hidden="true"
                                        className={`pointer-events-none absolute inset-0 opacity-90 transition-opacity duration-200 ease-in-out ${isSelected ? 'opacity-100' : 'group-hover:opacity-100'}`}
                                    >
                                        <div className="absolute -right-14 top-0 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(206,163,120,0.14)_0%,rgba(206,163,120,0)_72%)]" />
                                        <div className="absolute -left-10 bottom-0 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(119,82,98,0.1)_0%,rgba(119,82,98,0)_72%)]" />
                                    </div>
                                    <div
                                        className={`absolute inset-0 bg-gradient-to-r from-[hsl(var(--primary)/0.03)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${isSelected ? 'opacity-100' : ''}`}
                                    />
                                    <div
                                        className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary)/0.2)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${isSelected ? 'opacity-100' : ''}`}
                                    />
                                    <div
                                        className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl transition-all duration-300 ${isSelected ? 'bg-[hsl(var(--primary))] shadow-[0_0_12px_hsl(var(--primary)/0.6)]' : 'bg-[hsl(var(--primary)/0.2)] group-hover:bg-[hsl(var(--primary))] group-hover:shadow-[0_0_12px_hsl(var(--primary)/0.6)]'}`}
                                    />

                                    <div className="flex items-center gap-4 px-6 py-5 pl-7 relative z-10">
                                        {staffMember.image_url ? (
                                            <div
                                                className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border border-[hsl(var(--border)/0.5)]"
                                                style={{
                                                    boxShadow:
                                                        '0 0 0 2px rgba(174,145,157,0.35), 0 0 0 1px rgba(119,82,98,0.15)',
                                                }}
                                            >
                                                <Image
                                                    src={staffMember.image_url}
                                                    alt={staffMember.name}
                                                    width={48}
                                                    height={48}
                                                    sizes="48px"
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="object-cover w-full h-full"
                                                />
                                            </div>
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-[rgba(255,253,250,0.85)] flex items-center justify-center text-[hsl(var(--primary))] text-lg font-semibold flex-shrink-0 border border-[hsl(var(--border)/0.5)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] contain: paint">
                                                {staffMember.name.charAt(0)}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h3
                                                className={
                                                    isSelected
                                                        ? 'font-serif font-medium tracking-[0.01em] transition-colors duration-200 text-[hsl(var(--beige-ebony))]'
                                                        : 'font-serif font-medium tracking-[0.01em] transition-colors duration-200 text-[hsl(var(--foreground))] group-hover:text-[hsl(var(--beige-ebony))]'
                                                }
                                            >
                                                {staffMember.name}
                                            </h3>
                                            <p className="text-[11px] text-[hsl(var(--muted-foreground))] mt-1 uppercase tracking-widest">
                                                {staffMember.title}
                                            </p>
                                            {staffMember.specialization && (
                                                <p className="text-[10px] text-[hsl(var(--primary)/0.8)] mt-0.5 uppercase tracking-widest">
                                                    {staffMember.specialization}
                                                </p>
                                            )}
                                        </div>
                                        {isSelected && (
                                            <Check
                                                size={20}
                                                className="text-[hsl(var(--primary))] drop-shadow-[0_0_8px_hsl(var(--primary)/0.4)]"
                                            />
                                        )}
                                    </div>
                                </button>
                            </li>
                        );
                    })
                )}
            </ul>
        </div>
    );
}

interface SelectedDoctorPanelProps {
    selectedStaff?: StaffMember;
    className?: string;
}

export function SelectedDoctorPanel({ selectedStaff, className }: SelectedDoctorPanelProps) {
    const { t } = useTranslation();

    const selectedStaffRequiresReception = selectedStaff
        ? requiresReceptionBooking(selectedStaff.name)
        : false;

    return (
        <div
            className={`relative min-w-0 overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.92)_0%,rgba(252,248,242,0.86)_45%,rgba(250,245,238,0.82)_100%)] px-5 py-4 backdrop-blur-xl saturate-[1.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)] transition-all duration-200 ease-in-out lg:px-6 lg:py-5 contain: paint ${className || ''}`}
        >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-90">
                <div
                    className="absolute inset-x-0 top-0 h-px"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.55) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.55) 70%, transparent 100%)',
                        boxShadow: '0 1px 10px 0 hsl(var(--warm) / 0.35)',
                    }}
                />
                <div className="absolute -right-14 top-0 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(206,163,120,0.16)_0%,rgba(206,163,120,0)_72%)]" />
                <div className="absolute -left-10 bottom-0 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(119,82,98,0.12)_0%,rgba(119,82,98,0)_72%)]" />
            </div>

            <div className="relative z-10">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="text-[10px] uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))]">
                            {t(
                                'consultation.specialist.selectedLabel',
                                'Wybrany specjalista'
                            )}
                        </div>
                        <div className="mt-2 h-px w-12 bg-[linear-gradient(90deg,rgba(174,145,157,0.58)_0%,rgba(206,163,120,0.9)_100%)]" />
                    </div>

                    <div className="rounded-full border border-[rgba(206,163,120,0.22)] bg-[rgba(255,253,250,0.52)] px-3 py-1 text-[9px] font-medium uppercase tracking-[0.22em] text-[hsl(var(--primary))] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                        {selectedStaff ? 'AMC' : 'Status'}
                    </div>
                </div>

                <p className="mt-4 min-h-6 text-[1.05rem] font-medium tracking-[0.01em] text-[hsl(var(--beige-ebony))] font-serif sm:text-[1.125rem]">
                    {selectedStaff?.name ||
                        t(
                            'consultation.specialist.noneSelected',
                            'Nie wybrano jeszcze lekarza'
                        )}
                </p>

                <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[hsl(var(--primary)/0.82)]">
                    {selectedStaff
                        ? selectedStaff.title
                        : t(
                              'consultation.specialist.statusIdle',
                              'Oczekuje na wybór lekarza'
                          )}
                </p>

                <p className="mt-3 min-h-10 text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
                    {selectedStaff
                        ? selectedStaffRequiresReception
                            ? ARTUR_RECEPTION_MESSAGE
                            : selectedStaff.specialization || selectedStaff.title
                        : t(
                              'consultation.specialist.selectionHint',
                              'Po wyborze lekarza przycisk kontynuacji aktywuje przekierowanie do zewnętrznego terminarza AMC.'
                          )}
                </p>
            </div>
        </div>
    );
}

export type { StaffMember };
export { requiresReceptionBooking, ARTUR_RECEPTION_MESSAGE, EXTERNAL_BOOKING_URL, getExternalBookingUrl };

