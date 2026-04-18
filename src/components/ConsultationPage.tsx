'use client';

import { logger } from '@/lib/client-logger';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../services/adminApi';
import { trackVisitEvent } from '@/lib/visitTracking';
import PageIntroBackground from '../components/PageIntroBackground';
import SectionIntroPanel from './SectionIntroPanel';

const EXTERNAL_BOOKING_URL = 'https://www.znanylekarz.pl/placowki/amc-art-medical-center';

interface StaffMember {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    image_url?: string | null;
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

    const handleContinue = () => {
        if (!selectedStaffId) {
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
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <p className="text-[10px] uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))] mb-2">
                                        {t('consultation.specialist.eyebrow', 'Krok 1')}
                                    </p>
                                    <h2 className="text-xl font-semibold text-[hsl(var(--beige-ebony))] font-serif tracking-tight">
                                        {t(
                                            'consultation.specialist.title',
                                            'Wybierz specjalistę AMC'
                                        )}
                                    </h2>
                                    <p className="text-sm text-[hsl(var(--muted-foreground))] mt-2 max-w-2xl tracking-wide">
                                        {t(
                                            'consultation.specialist.subtitle',
                                            'Wybierz lekarza, a następnie przejdź do zewnętrznego kalendarza rezerwacji AMC.'
                                        )}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-beige-medium/55 bg-[hsl(var(--beige-lightest)/0.62)] px-4 py-3 text-sm text-[hsl(var(--beige-ebony))] shadow-[0_8px_24px_rgba(45,32,44,0.08)]">
                                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))]">
                                        <ExternalLink size={14} />
                                        {t(
                                            'consultation.specialist.redirectLabel',
                                            'Przekierowanie'
                                        )}
                                    </div>
                                    <p className="mt-2 max-w-xs leading-relaxed">
                                        {t(
                                            'consultation.specialist.redirectNote',
                                            'Po kliknięciu kontynuuj profil placówki AMC w ZnanyLekarz otworzy się w nowej karcie.'
                                        )}
                                    </p>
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
                                        <div
                                            className="flex justify-center py-12"
                                            aria-live="polite"
                                        >
                                            <div className="h-16 w-full max-w-md rounded-2xl bg-[hsl(var(--secondary)/0.35)] animate-pulse" />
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
                                                        rounded-2xl border border-beige-medium/55
                                                        bg-[hsl(var(--beige-lightest)/0.58)] backdrop-blur-md
                                                        hover:border-beige-richest/65
                                                        hover:shadow-[0_8px_30px_rgba(var(--beige-richest-rgb),0.2)]
                                                        hover:-translate-y-1
                                                        transition-all duration-400 ease-out
                                                        overflow-hidden
                                                        ${isSelected ? 'border-beige-richest/70 shadow-[0_8px_30px_rgba(var(--beige-richest-rgb),0.22)] -translate-y-1' : ''}
                                                    `}
                                                >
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
                                                                {/* #region agent log */}
                                                                {typeof window !== 'undefined'
                                                                    ? (() => {
                                                                          fetch(
                                                                              'http://127.0.0.1:7467/ingest/4d19e06f-8b2a-495f-bc81-df137284bb04',
                                                                              {
                                                                                  method: 'POST',
                                                                                  headers: {
                                                                                      'Content-Type':
                                                                                          'application/json',
                                                                                      'X-Debug-Session-Id':
                                                                                          'c4f242',
                                                                                  },
                                                                                  body: JSON.stringify(
                                                                                      {
                                                                                          sessionId:
                                                                                              'c4f242',
                                                                                          location:
                                                                                              'ConsultationPage.tsx:staffAvatar',
                                                                                          message:
                                                                                              'consultation staff Image',
                                                                                          data: {
                                                                                              hypothesisId:
                                                                                                  'H3',
                                                                                              srcTail:
                                                                                                  staffMember.image_url.slice(
                                                                                                      -64
                                                                                                  ),
                                                                                              className:
                                                                                                  'object-cover w-full h-full',
                                                                                              width: 48,
                                                                                              height: 48,
                                                                                          },
                                                                                          timestamp:
                                                                                              Date.now(),
                                                                                          runId:
                                                                                              'pre-fix',
                                                                                      }
                                                                                  )
                                                                              }
                                                                          ).catch(() => {});
                                                                          return null;
                                                                      })()
                                                                    : null}
                                                                {/* #endregion */}
                                                                <Image
                                                                    src={staffMember.image_url}
                                                                    alt={staffMember.name}
                                                                    width={48}
                                                                    height={48}
                                                                    className="object-cover w-full h-full"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="w-12 h-12 rounded-full bg-[hsl(var(--secondary)/0.5)] backdrop-blur-sm flex items-center justify-center text-[hsl(var(--primary))] text-lg font-semibold flex-shrink-0 border border-[hsl(var(--border)/0.5)]">
                                                                {staffMember.name.charAt(0)}
                                                            </div>
                                                        )}
                                                        <div className="flex-1 min-w-0">
                                                            <h3
                                                                className={
                                                                    isSelected
                                                                        ? 'font-medium tracking-tight transition-colors duration-200 text-[hsl(var(--beige-ebony))]'
                                                                        : 'font-medium tracking-tight transition-colors duration-200 text-[hsl(var(--foreground))] group-hover:text-[hsl(var(--beige-ebony))]'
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
                                    <button
                                        type="button"
                                        onClick={handleContinue}
                                        disabled={!selectedStaffId}
                                        className="
                                            w-full py-3.5 rounded-2xl font-medium tracking-wide
                                            bg-beige-richest text-[hsl(var(--beige-ebony))]
                                            hover:opacity-90 transition-all duration-200
                                            disabled:opacity-40 disabled:cursor-not-allowed
                                            flex items-center justify-center gap-2
                                            shadow-lg shadow-[rgba(var(--beige-richest-rgb),0.28)]
                                            font-serif
                                        "
                                    >
                                        {selectedStaffId ? (
                                            <>
                                                {t(
                                                    'consultation.specialist.continue',
                                                    'Kontynuuj do kalendarza rezerwacji'
                                                )}
                                                <ArrowRight size={17} />
                                            </>
                                        ) : (
                                            t(
                                                'consultation.specialist.selectPrompt',
                                                'Wybierz specjalistę aby kontynuować'
                                            )
                                        )}
                                    </button>

                                    <div className="rounded-2xl border border-beige-medium/55 bg-[hsl(var(--beige-lightest)/0.6)] px-5 py-4 backdrop-blur-md shadow-[0_8px_24px_rgba(45,32,44,0.08)]">
                                        <div className="text-[10px] uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))] mb-2">
                                            {t(
                                                'consultation.specialist.selectedLabel',
                                                'Wybrany specjalista'
                                            )}
                                        </div>
                                        <p className="text-base font-medium text-[hsl(var(--beige-ebony))] min-h-6">
                                            {selectedStaff?.name ||
                                                t(
                                                    'consultation.specialist.noneSelected',
                                                    'Nie wybrano jeszcze lekarza'
                                                )}
                                        </p>
                                        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-2 leading-relaxed min-h-10">
                                            {selectedStaff
                                                ? selectedStaff.specialization ||
                                                  selectedStaff.title
                                                : t(
                                                      'consultation.specialist.selectionHint',
                                                      'Po wyborze lekarza przycisk kontynuacji aktywuje przekierowanie do zewnętrznego terminarza AMC.'
                                                  )}
                                        </p>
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
