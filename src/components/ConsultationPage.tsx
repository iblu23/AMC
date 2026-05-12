'use client';

import { logger } from '@/lib/client-logger';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Clock, Lock, Mail, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../services/adminApi';
import { trackVisitEvent } from '@/lib/visitTracking';
import PageIntroBackground from '../components/PageIntroBackground';
import SectionIntroPanel from './SectionIntroPanel';
import { LoadingBar } from '@/components/loading';

const EXTERNAL_BOOKING_URL = 'https://www.znanylekarz.pl/placowki/amc-art-medical-center';
const ARTUR_RECEPTION_MESSAGE =
    'Konsultacje z dr n. med. Arturem Śliwińskim są możliwe do rezerwacji poprzez recepcję Art Medical Center';

interface StaffMember {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    image_url?: string | null;
}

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

export default function Consultation() {
    const { t } = useTranslation();
    const consultationTitle = t('consultation.title');
    const [selectedStaffId, setSelectedStaffId] = useState<string>('');
    const [availableStaff, setAvailableStaff] = useState<StaffMember[]>([]);
    const [loadingStaff, setLoadingStaff] = useState(true);

    useEffect(() => {
        const fetchAvailableStaff = async () => {
            try {
                const response = await adminApi.getAvailableDoctors();
                setAvailableStaff(response.data || []);
            } catch (err) {
                logger.error('Failed to load available staff:', { error: err });
            } finally {
                setLoadingStaff(false);
            }
        };

        fetchAvailableStaff();
    }, []);

    const selectedStaff = availableStaff.find((staff) => staff.id === Number(selectedStaffId));
    const selectedStaffRequiresReception = selectedStaff
        ? requiresReceptionBooking(selectedStaff.name)
        : false;

    const handleContinue = () => {
        if (!selectedStaffId) {
            return;
        }

        if (selectedStaffRequiresReception) {
            window.location.href = 'tel:+48918202020';
            return;
        }

        trackVisitEvent({
            eventType: 'consultation_external_redirect',
            isConversion: true,
        });

        const bookingWindow = window.open(EXTERNAL_BOOKING_URL, '_blank', 'noopener,noreferrer');

        if (bookingWindow) {
            bookingWindow.opener = null;
            bookingWindow.focus();
        }
    };

    return (
        <div className="min-h-screen pt-32 pb-20 px-4 bg-transparent relative overflow-hidden">
            <PageIntroBackground />
            <div className="max-w-4xl mx-auto">
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <SectionIntroPanel
                        title={
                            <span
                                style={{
                                    color: 'rgb(119, 82, 98)',
                                }}
                            >
                                {consultationTitle}
                            </span>
                        }
                    />
                </section>

                <div className="w-full max-w-[1120px] lg:min-w-[900px] mx-auto relative group">
                    <div className="absolute -inset-4 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.15)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none rounded-[3rem]" />

                    <div className="surface-glass rounded-3xl overflow-hidden border border-beige-richest/35 shadow-[0_10px_36px_-8px_rgba(45,32,44,0.12)] backdrop-blur-2xl relative z-10 transition-all duration-500 bg-[hsl(var(--beige-lightest)/0.72)]">
                        <div
                            className="h-[2px] w-full"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.6) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.6) 70%, transparent 100%)',
                                boxShadow: '0 1px 10px 0 hsl(var(--warm) / 0.35)',
                            }}
                        />

                        <div className="px-6 sm:px-10 pt-8 pb-6 bg-gradient-to-b from-[hsl(var(--beige-cashmere)/0.35)] via-beige-lightest/20 to-transparent">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div className="relative max-w-2xl overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.76)_45%,rgba(250,245,238,0.72)_100%)] px-5 py-5 backdrop-blur-2xl saturate-[1.45] brightness-[1.01] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)] transition-all duration-200 ease-in-out sm:px-6 sm:py-6">
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 opacity-90"
                                    >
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
                                                <p className="text-[10px] uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))]">
                                                    {t('consultation.specialist.eyebrow', 'Krok 1')}
                                                </p>
                                                <div className="mt-2 h-px w-12 bg-[linear-gradient(90deg,rgba(174,145,157,0.58)_0%,rgba(206,163,120,0.9)_100%)]" />
                                            </div>

                                            <div className="rounded-full border border-[rgba(206,163,120,0.22)] bg-[rgba(255,253,250,0.52)] px-3 py-1 text-[9px] font-medium uppercase tracking-[0.22em] text-[hsl(var(--primary))] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                                                AMC
                                            </div>
                                        </div>

                                        <h2 className="mt-4 text-[1.15rem] font-medium text-[hsl(var(--beige-ebony))] font-serif tracking-[0.01em] sm:text-[1.35rem]">
                                            {t(
                                                'consultation.specialist.title',
                                                'Wybierz specjalistę AMC'
                                            )}
                                        </h2>
                                        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[hsl(var(--muted-foreground))] sm:text-[0.95rem]">
                                            {t(
                                                'consultation.specialist.subtitle',
                                                'Wybierz lekarza, a następnie przejdź do zewnętrznego kalendarza rezerwacji AMC.'
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-beige-medium/55 mx-6 sm:mx-10" />

                        <div className="p-6 sm:px-10 sm:py-8 bg-gradient-to-b from-[hsl(var(--beige-lightest)/0.45)] to-[hsl(var(--beige-pearl)/0.28)]">
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.28, ease: 'easeOut' }}
                            >
                                <div
                                    className="space-y-3"
                                    role="list"
                                    aria-label={t(
                                        'consultation.specialist.listAriaLabel',
                                        'Lista dostępnych specjalistów'
                                    )}
                                >
                                    {loadingStaff ? (
                                        <LoadingBar
                                            variant="simple"
                                            size="lg"
                                            className="py-12"
                                            label={t(
                                                'consultation.loadingStaff',
                                                'Loading specialists...'
                                            )}
                                        />
                                    ) : availableStaff.length === 0 ? (
                                        <p className="text-[hsl(var(--error,0_84%_60%))] text-sm tracking-wide">
                                            {t(
                                                'consultation.specialist.noAvailable',
                                                'Brak dostępnych specjalistów. Prosimy spróbować później.'
                                            )}
                                        </p>
                                    ) : (
                                        availableStaff.map((staffMember) => {
                                            const isSelected =
                                                selectedStaffId === String(staffMember.id);

                                            return (
                                                <button
                                                    key={staffMember.id}
                                                    type="button"
                                                    role="listitem"
                                                    aria-pressed={isSelected}
                                                    aria-label={t(
                                                        'consultation.specialist.selectDoctorAria',
                                                        { doctor: staffMember.name }
                                                    )}
                                                    onClick={() =>
                                                        setSelectedStaffId(String(staffMember.id))
                                                    }
                                                    className={`
                                                        w-full relative group text-left
                                                        rounded-[2rem] border border-[rgba(206,163,120,0.18)]
                                                        bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.76)_45%,rgba(250,245,238,0.72)_100%)]
                                                        backdrop-blur-2xl saturate-[1.45] brightness-[1.01]
                                                        hover:border-beige-richest/65
                                                        hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_12px_34px_rgba(var(--beige-richest-rgb),0.18)]
                                                        hover:-translate-y-1
                                                        transition-all duration-200 ease-in-out
                                                        overflow-hidden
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
                                                                    className="object-cover w-full h-full"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="w-12 h-12 rounded-full bg-[rgba(255,253,250,0.6)] backdrop-blur-sm flex items-center justify-center text-[hsl(var(--primary))] text-lg font-semibold flex-shrink-0 border border-[hsl(var(--border)/0.5)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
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
                                            );
                                        })
                                    )}
                                </div>

                                <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
                                    <div className="flex flex-col gap-2">
                                        <button
                                            type="button"
                                            onClick={handleContinue}
                                            disabled={!selectedStaffId}
                                            className="
                                            relative overflow-hidden w-full rounded-[2rem] border border-[rgba(206,163,120,0.18)]
                                            bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.76)_45%,rgba(250,245,238,0.72)_100%)]
                                            px-6 py-4 text-[hsl(var(--beige-ebony))]
                                            backdrop-blur-2xl saturate-[1.45] brightness-[1.01]
                                            shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)]
                                            hover:border-beige-richest/65 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_12px_34px_rgba(var(--beige-richest-rgb),0.18)] hover:-translate-y-1
                                            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0
                                            transition-all duration-200 ease-in-out font-serif
                                        "
                                        >
                                            <div
                                                aria-hidden="true"
                                                className="pointer-events-none absolute inset-0 opacity-90"
                                            >
                                                <div
                                                    className="absolute inset-x-0 top-0 h-px"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.55) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.55) 70%, transparent 100%)',
                                                        boxShadow:
                                                            '0 1px 10px 0 hsl(var(--warm) / 0.35)',
                                                    }}
                                                />
                                                <div className="absolute -right-14 top-0 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(206,163,120,0.16)_0%,rgba(206,163,120,0)_72%)]" />
                                                <div className="absolute -left-10 bottom-0 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(119,82,98,0.12)_0%,rgba(119,82,98,0)_72%)]" />
                                            </div>

                                            <span className="relative z-10 flex items-center justify-center gap-2 text-[0.96rem] font-medium tracking-[0.01em]">
                                                {selectedStaffRequiresReception ? (
                                                    <>
                                                        <Phone
                                                            size={16}
                                                            className="drop-shadow-[0_0_6px_rgba(119,82,98,0.18)]"
                                                        />
                                                        {t(
                                                            'consultation.specialist.callReception',
                                                            'Zadzwoń do recepcji'
                                                        )}
                                                    </>
                                                ) : selectedStaffId ? (
                                                    <>
                                                        {t(
                                                            'consultation.specialist.continue',
                                                            'Kontynuuj do kalendarza rezerwacji'
                                                        )}
                                                        <ArrowRight
                                                            size={17}
                                                            className="drop-shadow-[0_0_6px_rgba(119,82,98,0.18)]"
                                                        />
                                                    </>
                                                ) : (
                                                    t(
                                                        'consultation.specialist.selectPrompt',
                                                        'Wybierz specjalistę aby kontynuować'
                                                    )
                                                )}
                                            </span>
                                        </button>

                                        {selectedStaffId && !selectedStaffRequiresReception && (
                                            <div
                                                role="note"
                                                aria-label={t(
                                                    'consultation.redirect.trustNote.aria',
                                                    'Informacja o bezpiecznym przekierowaniu'
                                                )}
                                                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[rgba(206,163,120,0.15)] bg-[rgba(255,253,250,0.55)] backdrop-blur-sm"
                                            >
                                                <Lock
                                                    size={13}
                                                    className="flex-shrink-0 text-[hsl(var(--primary)/0.65)]"
                                                    aria-hidden="true"
                                                />
                                                <p className="text-[11px] leading-snug text-[hsl(var(--muted-foreground))] tracking-[0.02em]">
                                                    {t(
                                                        'consultation.redirect.trustNote',
                                                        'Bezpieczne przekierowanie do portalu ZnanyLekarz.pl gdzie dokonasz rezerwacji'
                                                    )}
                                                </p>
                                            </div>
                                        )}

                                        {selectedStaffRequiresReception && (
                                            <div
                                                role="note"
                                                aria-label={t(
                                                    'consultation.reception.contactPanel.aria',
                                                    'Dane kontaktowe recepcji AMC'
                                                )}
                                                className="overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.76)_45%,rgba(250,245,238,0.72)_100%)] px-5 py-5 backdrop-blur-2xl saturate-[1.45] brightness-[1.01] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)]"
                                            >
                                                <p className="text-[10px] uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))] mb-3">
                                                    {t(
                                                        'consultation.reception.contactHeading',
                                                        'Dane kontaktowe recepcji'
                                                    )}
                                                </p>
                                                <ul className="space-y-2.5">
                                                    <li>
                                                        <a
                                                            href="tel:+48918202020"
                                                            className="flex items-center gap-2.5 text-sm text-[hsl(var(--beige-ebony))] hover:text-[hsl(var(--primary))] transition-colors duration-150"
                                                            aria-label={t(
                                                                'consultation.reception.phone1.aria',
                                                                'Zadzwoń pod numer +48 91 820 20 20'
                                                            )}
                                                        >
                                                            <Phone
                                                                size={13}
                                                                className="flex-shrink-0 text-[hsl(var(--primary)/0.7)]"
                                                                aria-hidden="true"
                                                            />
                                                            <span className="font-medium tracking-[0.02em]">
                                                                +48 91 820 20 20
                                                            </span>
                                                        </a>
                                                    </li>
                                                    <li>
                                                        <a
                                                            href="tel:+48797702401"
                                                            className="flex items-center gap-2.5 text-sm text-[hsl(var(--beige-ebony))] hover:text-[hsl(var(--primary))] transition-colors duration-150"
                                                            aria-label={t(
                                                                'consultation.reception.phone2.aria',
                                                                'Zadzwoń pod numer +48 797 702 401'
                                                            )}
                                                        >
                                                            <Phone
                                                                size={13}
                                                                className="flex-shrink-0 text-[hsl(var(--primary)/0.7)]"
                                                                aria-hidden="true"
                                                            />
                                                            <span className="font-medium tracking-[0.02em]">
                                                                +48 797 702 401
                                                            </span>
                                                        </a>
                                                    </li>
                                                    <li>
                                                        <a
                                                            href="mailto:amc@artmedicalcenter.eu"
                                                            className="flex items-center gap-2.5 text-sm text-[hsl(var(--beige-ebony))] hover:text-[hsl(var(--primary))] transition-colors duration-150"
                                                            aria-label={t(
                                                                'consultation.reception.email.aria',
                                                                'Wyślij e-mail na adres amc@artmedicalcenter.eu'
                                                            )}
                                                        >
                                                            <Mail
                                                                size={13}
                                                                className="flex-shrink-0 text-[hsl(var(--primary)/0.7)]"
                                                                aria-hidden="true"
                                                            />
                                                            <span className="font-medium tracking-[0.02em]">
                                                                amc@artmedicalcenter.eu
                                                            </span>
                                                        </a>
                                                    </li>
                                                    <li className="flex items-center gap-2.5 text-sm text-[hsl(var(--muted-foreground))]">
                                                        <Clock
                                                            size={13}
                                                            className="flex-shrink-0 text-[hsl(var(--primary)/0.7)]"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="tracking-[0.02em]">
                                                            {t(
                                                                'consultation.reception.hours',
                                                                'Pon–Pt 10:00–17:00'
                                                            )}
                                                        </span>
                                                    </li>
                                                </ul>
                                            </div>
                                        )}
                                    </div>

                                    <div className="relative overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.88)_0%,rgba(252,248,242,0.76)_45%,rgba(250,245,238,0.72)_100%)] px-5 py-4 backdrop-blur-2xl saturate-[1.45] brightness-[1.01] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)] transition-all duration-200 ease-in-out lg:px-6 lg:py-5">
                                        <div
                                            aria-hidden="true"
                                            className="pointer-events-none absolute inset-0 opacity-90"
                                        >
                                            <div
                                                className="absolute inset-x-0 top-0 h-px"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.55) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.55) 70%, transparent 100%)',
                                                    boxShadow:
                                                        '0 1px 10px 0 hsl(var(--warm) / 0.35)',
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
                                                        : selectedStaff.specialization ||
                                                          selectedStaff.title
                                                    : t(
                                                          'consultation.specialist.selectionHint',
                                                          'Po wyborze lekarza przycisk kontynuacji aktywuje przekierowanie do zewnętrznego terminarza AMC.'
                                                      )}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
