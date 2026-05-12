'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PageIntroBackground from '@/components/PageIntroBackground';
import SectionIntroPanel from '@/components/SectionIntroPanel';
import { DoctorSelector, SelectedDoctorPanel, type StaffMember } from './DoctorSelector.client';
import { BookingCTA } from './BookingCTA.client';
import { AMC_OPTIMIZED_ANIMATIONS_CSS } from '../_lib/motion-optimizations';

interface ConsultationShellProps {
    initialStaff?: StaffMember[];
    consultationTitle: string;
}

export function ConsultationShell({ initialStaff, consultationTitle }: ConsultationShellProps) {
    const { t } = useTranslation();
    const [selectedStaffId, setSelectedStaffId] = useState<string>('');
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | undefined>(undefined);

    const handleSelect = (staffId: string, staff: StaffMember | undefined) => {
        setSelectedStaffId(staffId);
        setSelectedStaff(staff);
    };

    return (
        <>
            {/* Inject optimized animation CSS */}
            <style dangerouslySetInnerHTML={{ __html: AMC_OPTIMIZED_ANIMATIONS_CSS }} />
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

                    <div className="surface-glass rounded-3xl overflow-hidden border border-beige-richest/35 shadow-[0_10px_36px_-8px_rgba(45,32,44,0.12)] backdrop-blur-xl relative z-10 transition-all duration-500 bg-[hsl(var(--beige-lightest)/0.78)] contain: layout paint">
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
                                <div className="relative max-w-2xl overflow-hidden rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.92)_0%,rgba(252,248,242,0.86)_45%,rgba(250,245,238,0.82)_100%)] px-5 py-5 backdrop-blur-xl saturate-[1.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_16px_40px_-16px_rgba(45,32,44,0.24)] transition-all duration-200 ease-in-out sm:px-6 sm:py-6 contain: paint">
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
                            <DoctorSelector
                                initialStaff={initialStaff}
                                onSelect={handleSelect}
                                selectedStaffId={selectedStaffId}
                            />

                            {/* One shared row: reception / CTA (left), wybrany specjalista (right). md+ = side‑by‑side */}
                            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)] md:items-start">
                                <SelectedDoctorPanel
                                    selectedStaff={selectedStaff}
                                    className="md:col-start-2 md:row-start-1"
                                />
                                <div className="min-w-0 md:col-start-1 md:row-start-1">
                                    <BookingCTA
                                        selectedStaffId={selectedStaffId}
                                        selectedStaff={selectedStaff}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </>
    );
}
