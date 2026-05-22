'use client';

import { useEffect } from 'react';
import { ArrowRight, Lock, Mail, Phone, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { trackConversionBeacon, preWarmAttribution } from '@/lib/visitTracking';
import type { StaffMember } from '../_lib/types';
import { requiresReceptionBooking, getExternalBookingUrl } from './DoctorSelector.client';

interface BookingCTAProps {
    selectedStaffId: string;
    selectedStaff?: StaffMember;
}

export function BookingCTA({ selectedStaffId, selectedStaff }: BookingCTAProps) {
    const { t } = useTranslation();

    const selectedStaffRequiresReception = selectedStaff
        ? requiresReceptionBooking(selectedStaff.name)
        : false;

    useEffect(() => {
        preWarmAttribution();
    }, []);

    const handleContinue = () => {
        if (!selectedStaffId) {
            return;
        }

        if (selectedStaffRequiresReception) {
            window.location.href = 'tel:+48918202020';
            trackConversionBeacon({ eventType: 'consultation_reception_call' });
            return;
        }

        const bookingUrl = selectedStaff ? getExternalBookingUrl(selectedStaff.name) : getExternalBookingUrl('');
        const bookingWindow = window.open(bookingUrl, '_blank', 'noopener,noreferrer');

        if (bookingWindow) {
            bookingWindow.opener = null;
            bookingWindow.focus();
        }

        trackConversionBeacon({ eventType: 'consultation_external_redirect' });
    };

    return (
        <div className="flex flex-col gap-2 min-w-0">
                <button
                    type="button"
                    onClick={handleContinue}
                    disabled={!selectedStaffId}
                    className="
                        relative overflow-hidden w-full rounded-[2rem] border border-[rgba(206,163,120,0.18)]
                        bg-[linear-gradient(160deg,rgba(255,253,250,0.92)_0%,rgba(252,248,242,0.86)_45%,rgba(250,245,238,0.82)_100%)]
                        px-6 py-4 text-[hsl(var(--beige-ebony))]
                        backdrop-blur-xl saturate-[1.2]
                        shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)]
                        hover:border-beige-richest/65 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_12px_34px_rgba(var(--beige-richest-rgb),0.18)] hover:-translate-y-1
                        disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0
                        transition-all duration-200 ease-in-out font-serif
                        contain: paint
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
                                boxShadow: '0 1px 10px 0 hsl(var(--warm) / 0.35)',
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
                        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[rgba(206,163,120,0.15)] bg-[rgba(255,253,250,0.72)] contain: paint"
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
                        className="overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.92)_0%,rgba(252,248,242,0.86)_45%,rgba(250,245,238,0.82)_100%)] px-5 py-5 backdrop-blur-xl saturate-[1.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)] contain: paint"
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
    );
}
