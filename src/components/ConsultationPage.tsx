import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Check, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import Image from 'next/image';
import { adminApi } from '../services/adminApi';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';

type BookingStep = 'specialist' | 'calendar' | 'time' | 'form' | 'confirmation';

interface ConsultationData {
    date: string;
    time: string;
    name: string;
    email: string;
    phone: string;
    notes: string;
    staff_id: string;
}

interface TimeSlot {
    time: string;
    end_time: string;
    available: boolean;
}

export default function Consultation() {
    const { t, i18n } = useTranslation();
    const [step, setStep] = useState<BookingStep>('specialist');
    const [consultationData, setConsultationData] = useState<ConsultationData>({
        date: '',
        time: '',
        name: '',
        email: '',
        phone: '',
        notes: '',
        staff_id: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [bookingId, setBookingId] = useState<string | null>(null);
    const [availableStaff, setAvailableStaff] = useState<
        Array<{
            id: number;
            name: string;
            title: string;
            specialization?: string;
            consultation_duration_minutes?: number;
        }>
    >([]);
    const [loadingStaff, setLoadingStaff] = useState(true);
    const [availableDates, setAvailableDates] = useState<string[]>([]);
    const [loadingDates, setLoadingDates] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Fetch available staff on component mount
    useEffect(() => {
        const fetchAvailableStaff = async () => {
            try {
                const response = await adminApi.getAvailableStaff();
                setAvailableStaff(response.data || []);
            } catch (err) {
                console.error('Failed to load available staff:', err);
            } finally {
                setLoadingStaff(false);
            }
        };

        fetchAvailableStaff();
    }, []);

    // Fetch available dates when specialist is selected
    useEffect(() => {
        if (!consultationData.staff_id) {
            setAvailableDates([]);
            return;
        }

        const fetchAvailableDates = async () => {
            setLoadingDates(true);
            try {
                const startDate = new Date();
                const endDate = new Date();
                endDate.setDate(endDate.getDate() + 60); // 60 days ahead

                const response = await adminApi.getStaffAvailableDates(
                    parseInt(consultationData.staff_id),
                    startDate.toISOString().split('T')[0],
                    endDate.toISOString().split('T')[0]
                );
                setAvailableDates(response.data || []);
            } catch (err) {
                console.error('Failed to load available dates:', err);
                setAvailableDates([]);
            } finally {
                setLoadingDates(false);
            }
        };

        fetchAvailableDates();
    }, [consultationData.staff_id]);

    // Fetch available slots when date is selected
    useEffect(() => {
        if (!consultationData.staff_id || !consultationData.date) {
            setAvailableSlots([]);
            return;
        }

        const fetchSlots = async () => {
            setLoadingSlots(true);
            try {
                const response = await adminApi.getStaffAvailableSlots(
                    parseInt(consultationData.staff_id),
                    consultationData.date
                );
                setAvailableSlots(response.data || []);
            } catch (err) {
                console.error('Failed to load slots:', err);
                setAvailableSlots([]);
            } finally {
                setLoadingSlots(false);
            }
        };

        fetchSlots();
    }, [consultationData.staff_id, consultationData.date]);

    const handleSpecialistSelect = (staffId: string) => {
        setConsultationData((prev) => ({
            ...prev,
            staff_id: staffId,
            date: '',
            time: '',
        }));
    };

    const handleDateSelect = (dateStr: string) => {
        setConsultationData((prev) => ({
            ...prev,
            date: dateStr,
            time: '',
        }));
    };

    const handleTimeSelect = (time: string) => {
        setConsultationData((prev) => ({
            ...prev,
            time,
        }));
    };

    const handleContinueToCalendar = () => {
        if (consultationData.staff_id) {
            setStep('calendar');
        }
    };

    const handleContinueToTime = () => {
        if (consultationData.date) {
            setStep('time');
        }
    };

    const handleContinueToForm = () => {
        if (consultationData.time) {
            setStep('form');
        }
    };

    // Get calendar days for the current month
    const getMonthDays = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const days: (Date | null)[] = [];

        // Add empty slots for days before the first day
        const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Monday = 0
        for (let i = 0; i < startDay; i++) {
            days.push(null);
        }

        // Add all days of the month
        for (let d = 1; d <= lastDay.getDate(); d++) {
            days.push(new Date(year, month, d));
        }

        return days;
    };

    const isDateAvailable = (date: Date | null): boolean => {
        if (!date) return false;
        const dateStr = date.toISOString().split('T')[0];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date >= today && availableDates.includes(dateStr);
    };

    const getSelectedStaff = () => {
        return availableStaff.find((s) => s.id === parseInt(consultationData.staff_id));
    };

    const formatFullDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString(i18n.language, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await adminApi.createConsultation({
                customer_name: consultationData.name,
                customer_email: consultationData.email,
                customer_phone: consultationData.phone,
                booking_date: consultationData.date,
                booking_time: consultationData.time,
                notes: consultationData.notes || 'Bezpłatna konsultacja',
                staff_id: parseInt(consultationData.staff_id),
            });

            if (response.success) {
                if (response.data && response.data.id) {
                    setBookingId(
                        `AMC-${new Date().getFullYear()}-${response.data.id.toString().padStart(4, '0')}`
                    );
                }
                setStep('confirmation');
            } else {
                throw new Error(response.error || 'Failed to submit');
            }
        } catch (err) {
            console.error('Consultation booking error:', err);
            const errorMessage =
                err instanceof Error ? err.message : t('contact.form.errorMessage');
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen pt-32 pb-20 px-4 bg-transparent relative overflow-hidden">
            <SEO
                title="Free Consultation – Schedule Today"
                description="Schedule a free consultation with our board-certified plastic surgeons at Art Medical Center AMC in Szczecin. Choose your specialist, date, and time online."
                canonical="/konsultacja"
                keywords={[
                    'free consultation',
                    'plastic surgery consultation',
                    'schedule appointment',
                    'bezpłatna konsultacja',
                    'konsultacja chirurgia plastyczna',
                ]}
            />
            <PageIntroBackground />
            <div className="max-w-4xl mx-auto">
                {/* Premium Glass Panel Intro */}
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-2xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[1.75rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[1.75rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[1.75rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[1.75rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-8 md:px-10 md:py-10">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-6"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.1 }}
                                            >
                                                <div className="relative w-10 h-10 md:w-12 md:h-12">
                                                    <Image
                                                        src="/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-0.5"
                                                        sizes="(max-width: 768px) 40px, 48px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title */}
                                            <motion.h1
                                                className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-[1.2] text-center mb-5"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <span className="text-foreground">
                                                    {t('consultation.title')}
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-5"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.3 }}
                                            >
                                                <div className="h-px w-20 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle */}
                                            <motion.p
                                                className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 15 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.4 }}
                                            >
                                                <span className="text-foreground/80">
                                                    {t('consultation.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-5"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.4, delay: 0.5 }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1 h-1 rounded-full bg-primary/40" />
                                                    <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Outer glassmorphic shell */}
                <div className="max-w-2xl mx-auto relative group">
                    {/* Ambient Background Glow Effect */}
                    <div className="absolute -inset-4 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.15)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none rounded-[3rem]" />

                    <div className="surface-glass rounded-3xl overflow-hidden border border-[hsl(var(--border)/0.5)] shadow-[0_8px_32px_-4px_rgba(0,0,0,0.1)] backdrop-blur-2xl relative z-10 transition-all duration-500">
                        {/* Top accent line */}
                        <div
                            className="h-[2px] w-full"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.6) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.6) 70%, transparent 100%)',
                                boxShadow: '0 1px 10px 0 hsl(var(--warm) / 0.35)',
                            }}
                        />

                        {/* Progress Stepper */}
                        <div className="px-6 sm:px-8 pt-8 pb-6 bg-gradient-to-b from-[hsl(var(--primary)/0.02)] to-transparent">
                            <div className="flex items-center justify-between">
                                {[
                                    {
                                        key: 'specialist',
                                        label: t('consultation.steps.specialist', 'Specjalista'),
                                    },
                                    {
                                        key: 'calendar',
                                        label: t('consultation.steps.date', 'Data'),
                                    },
                                    { key: 'time', label: t('consultation.steps.time', 'Godzina') },
                                    { key: 'form', label: t('consultation.steps.data', 'Dane') },
                                    {
                                        key: 'confirmation',
                                        label: t(
                                            'consultation.steps.confirmation',
                                            'Potwierdzenie'
                                        ),
                                    },
                                ].map((stepItem, i, arr) => {
                                    const stepOrder = [
                                        'specialist',
                                        'calendar',
                                        'time',
                                        'form',
                                        'confirmation',
                                    ];
                                    const currentIdx = stepOrder.indexOf(step);
                                    const itemIdx = stepOrder.indexOf(stepItem.key);
                                    const isCurrent = step === stepItem.key;
                                    const isCompleted = currentIdx > itemIdx;

                                    return (
                                        <div
                                            key={stepItem.key}
                                            className="flex items-center flex-1 last:flex-none"
                                        >
                                            {/* Step indicator */}
                                            <div className="flex flex-col items-center gap-2">
                                                <div
                                                    className={`
                                                        w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium
                                                        transition-all duration-500 ease-out relative z-10
                                                        ${
                                                            isCurrent
                                                                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_0_20px_hsl(var(--primary)/0.4)] scale-110'
                                                                : isCompleted
                                                                  ? 'bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.4)] shadow-[inset_0_0_10px_hsl(var(--primary)/0.1)]'
                                                                  : 'bg-[hsl(var(--secondary)/0.3)] text-[hsl(var(--muted-foreground)/0.7)] border border-[hsl(var(--border))] backdrop-blur-md'
                                                        }
                                                    `}
                                                >
                                                    {isCompleted ? (
                                                        <Check size={14} strokeWidth={2.5} />
                                                    ) : (
                                                        <span>{i + 1}</span>
                                                    )}
                                                </div>
                                                <span
                                                    className={`
                                                        text-[10px] uppercase tracking-[0.15em] font-medium hidden sm:block
                                                        transition-all duration-500
                                                        ${
                                                            isCurrent
                                                                ? 'text-[hsl(var(--foreground))] drop-shadow-[0_0_8px_hsl(var(--primary)/0.3)]'
                                                                : isCompleted
                                                                  ? 'text-[hsl(var(--muted-foreground))]'
                                                                  : 'text-[hsl(var(--muted-foreground)/0.5)]'
                                                        }
                                                    `}
                                                >
                                                    {stepItem.label}
                                                </span>
                                            </div>

                                            {/* Connecting hairline */}
                                            {i < arr.length - 1 && (
                                                <div className="flex-1 mx-2 sm:mx-3 mt-[-1.25rem] sm:mt-[-1.25rem] relative">
                                                    <div
                                                        className={`
                                                            h-[2px] w-full transition-all duration-500 rounded-full
                                                            ${
                                                                isCompleted
                                                                    ? 'bg-[hsl(var(--primary)/0.5)] shadow-[0_0_8px_hsl(var(--primary)/0.3)]'
                                                                    : 'bg-[hsl(var(--border)/0.5)]'
                                                            }
                                                        `}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Separator */}
                        <div className="h-px bg-[hsl(var(--border)/0.5)] mx-6 sm:mx-8" />

                        {/* Content area */}
                        <div className="p-6 sm:p-8">
                            <AnimatePresence>
                                {step === 'specialist' && (
                                    <motion.div
                                        key="specialist"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                    >
                                        <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                                            {t(
                                                'consultation.specialist.title',
                                                'Wybierz specjalistę AMC'
                                            )}
                                        </h2>
                                        <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                                            {t(
                                                'consultation.specialist.subtitle',
                                                'Wybierz lekarza, z którym chcesz się skonsultować'
                                            )}
                                        </p>

                                        <div className="space-y-3">
                                            {loadingStaff ? (
                                                <div className="flex justify-center py-12">
                                                    <div className="relative w-10 h-10">
                                                        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[hsl(var(--primary))] animate-spin" />
                                                        <div className="absolute inset-1 rounded-full border border-[hsl(var(--border))]" />
                                                    </div>
                                                </div>
                                            ) : availableStaff.length === 0 ? (
                                                <p className="text-[hsl(var(--error,0_84%_60%))] text-sm tracking-wide">
                                                    {t(
                                                        'consultation.specialist.noAvailable',
                                                        'Brak dostępnych specjalistów. Prosimy spróbować później.'
                                                    )}
                                                </p>
                                            ) : (
                                                availableStaff.map((staffMember) => (
                                                    <button
                                                        key={staffMember.id}
                                                        onClick={() =>
                                                            handleSpecialistSelect(
                                                                String(staffMember.id)
                                                            )
                                                        }
                                                        className={`
                                                w-full relative group text-left
                                                rounded-2xl border border-[hsl(var(--border)/0.5)]
                                                bg-[hsl(var(--card)/var(--card-opacity,0.5))] backdrop-blur-md
                                                hover:border-[hsl(var(--primary)/0.6)]
                                                hover:shadow-[0_8px_30px_hsl(var(--primary)/0.12)]
                                                hover:-translate-y-1
                                                transition-all duration-400 ease-out
                                                overflow-hidden
                                                ${consultationData.staff_id === String(staffMember.id) ? 'border-[hsl(var(--primary)/0.4)] shadow-[0_8px_30px_hsl(var(--primary)/0.12)] -translate-y-1' : ''}
                                            `}
                                                    >
                                                        {/* Ambient inner glow on hover */}
                                                        <div
                                                            className={`absolute inset-0 bg-gradient-to-r from-[hsl(var(--primary)/0.03)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${consultationData.staff_id === String(staffMember.id) ? 'opacity-100' : ''}`}
                                                        />

                                                        {/* Top inner gradient border for metallic feel */}
                                                        <div
                                                            className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary)/0.2)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${consultationData.staff_id === String(staffMember.id) ? 'opacity-100' : ''}`}
                                                        />

                                                        <div
                                                            className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl transition-all duration-300 ${consultationData.staff_id === String(staffMember.id) ? 'bg-[hsl(var(--primary))] shadow-[0_0_12px_hsl(var(--primary)/0.6)]' : 'bg-[hsl(var(--primary)/0.2)] group-hover:bg-[hsl(var(--primary))] group-hover:shadow-[0_0_12px_hsl(var(--primary)/0.6)]'}`}
                                                        />

                                                        <div className="flex items-center gap-4 px-6 py-5 pl-7 relative z-10">
                                                            <div className="w-12 h-12 rounded-full bg-[hsl(var(--secondary)/0.5)] backdrop-blur-sm flex items-center justify-center text-[hsl(var(--primary))] text-lg font-semibold flex-shrink-0 border border-[hsl(var(--border)/0.5)]">
                                                                {staffMember.name.charAt(0)}
                                                            </div>
                                                            <div className="flex-1">
                                                                <h3
                                                                    className={`font-medium tracking-tight transition-colors duration-200 ${consultationData.staff_id === String(staffMember.id) ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--foreground))] group-hover:text-[hsl(var(--primary))]'}`}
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
                                                            {consultationData.staff_id ===
                                                                String(staffMember.id) && (
                                                                <Check
                                                                    size={20}
                                                                    className="text-[hsl(var(--primary))] drop-shadow-[0_0_8px_hsl(var(--primary)/0.4)]"
                                                                />
                                                            )}
                                                        </div>
                                                    </button>
                                                ))
                                            )}
                                        </div>

                                        <div className="mt-8">
                                            <button
                                                onClick={handleContinueToCalendar}
                                                disabled={!consultationData.staff_id}
                                                className="
                                        w-full py-3.5 rounded-2xl font-medium tracking-wide
                                        bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]
                                        hover:opacity-90 transition-all duration-200
                                        disabled:opacity-40 disabled:cursor-not-allowed
                                        flex items-center justify-center gap-2
                                        shadow-lg shadow-[hsl(var(--primary)/0.15)]
                                        font-display
                                    "
                                            >
                                                {consultationData.staff_id ? (
                                                    <>
                                                        {t(
                                                            'consultation.specialist.continue',
                                                            'Dalej - Wybierz datę'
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
                                        </div>
                                    </motion.div>
                                )}

                                {/* Step 2: Calendar (Date Selection) */}
                                {step === 'calendar' && (
                                    <motion.div
                                        key="calendar"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                    >
                                        <button
                                            onClick={() => setStep('specialist')}
                                            className="flex items-center gap-1 text-[hsl(var(--primary))] text-sm mb-5 hover:opacity-80 transition-opacity tracking-wide"
                                        >
                                            <ChevronLeft size={15} />{' '}
                                            {t(
                                                'consultation.calendar.changeSpecialist',
                                                'Zmień specjalistę'
                                            )}
                                        </button>

                                        <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                                            {t('consultation.calendar.selectDate', 'Wybierz datę')}
                                        </h2>
                                        <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                                            {getSelectedStaff()?.name} - {getSelectedStaff()?.title}
                                        </p>

                                        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/var(--card-opacity,0.5))] p-5 sm:p-6 mb-8">
                                            {/* Month Navigation */}
                                            <div className="flex items-center justify-between mb-5">
                                                <button
                                                    onClick={() =>
                                                        setCurrentMonth(
                                                            (prev) =>
                                                                new Date(
                                                                    prev.getFullYear(),
                                                                    prev.getMonth() - 1,
                                                                    1
                                                                )
                                                        )
                                                    }
                                                    className="w-9 h-9 rounded-full flex items-center justify-center text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))] transition-all duration-200"
                                                >
                                                    <ChevronLeft size={18} />
                                                </button>
                                                <span className="font-display font-medium text-[hsl(var(--foreground))] tracking-tight capitalize">
                                                    {currentMonth.toLocaleDateString(
                                                        i18n.language,
                                                        { month: 'long', year: 'numeric' }
                                                    )}
                                                </span>
                                                <button
                                                    onClick={() =>
                                                        setCurrentMonth(
                                                            (prev) =>
                                                                new Date(
                                                                    prev.getFullYear(),
                                                                    prev.getMonth() + 1,
                                                                    1
                                                                )
                                                        )
                                                    }
                                                    className="w-9 h-9 rounded-full flex items-center justify-center text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))] transition-all duration-200"
                                                >
                                                    <ChevronRight size={18} />
                                                </button>
                                            </div>

                                            {loadingDates ? (
                                                <div className="flex justify-center py-12">
                                                    <div className="relative w-10 h-10">
                                                        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[hsl(var(--primary))] animate-spin" />
                                                        <div className="absolute inset-1 rounded-full border border-[hsl(var(--border))]" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    {/* Weekday Headers */}
                                                    <div className="grid grid-cols-7 gap-1 mb-2">
                                                        {[
                                                            'Pon',
                                                            'Wt',
                                                            'Śr',
                                                            'Czw',
                                                            'Pt',
                                                            'Sob',
                                                            'Nd',
                                                        ].map((day) => (
                                                            <div
                                                                key={day}
                                                                className="text-center text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] py-2"
                                                            >
                                                                {day}
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {/* Calendar Grid */}
                                                    <div className="grid grid-cols-7 gap-1 relative z-10">
                                                        {/* Ambient calendar glow */}
                                                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.03)_0%,transparent_70%)] pointer-events-none" />

                                                        {getMonthDays().map((date, i) => {
                                                            if (!date)
                                                                return (
                                                                    <div
                                                                        key={`empty-${i}`}
                                                                        className="p-3"
                                                                    />
                                                                );

                                                            const dateStr = date
                                                                .toISOString()
                                                                .split('T')[0];
                                                            const isAvailable =
                                                                isDateAvailable(date);
                                                            const isSelected =
                                                                consultationData.date === dateStr;

                                                            return (
                                                                <button
                                                                    key={dateStr}
                                                                    onClick={() =>
                                                                        isAvailable &&
                                                                        handleDateSelect(dateStr)
                                                                    }
                                                                    disabled={!isAvailable}
                                                                    className={`
                                                            relative h-10 w-full rounded-xl flex items-center justify-center text-sm transition-all duration-300
                                                            ${
                                                                !isAvailable
                                                                    ? 'text-[hsl(var(--muted-foreground))] opacity-20 cursor-not-allowed'
                                                                    : isSelected
                                                                      ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_4px_15px_hsl(var(--primary)/0.4)] font-medium scale-105 z-10'
                                                                      : 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary)/0.5)] hover:text-[hsl(var(--primary))] hover:shadow-[0_2px_8px_hsl(var(--primary)/0.1)]'
                                                            }
                                                        `}
                                                                >
                                                                    {date.getDate()}
                                                                    {isSelected && (
                                                                        <div className="absolute inset-0 rounded-xl border border-[hsl(var(--primary-foreground)/0.3)] shadow-[inset_0_0_8px_hsl(var(--primary-foreground)/0.2)] pointer-events-none" />
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                    {availableDates.length === 0 && (
                                                        <p className="text-center text-[hsl(var(--muted-foreground))] py-4 text-xs tracking-wide">
                                                            {t(
                                                                'consultation.calendar.noAvailableDates',
                                                                'Brak dostępnych terminów. Specjalista nie ma ustawionego harmonogramu.'
                                                            )}
                                                        </p>
                                                    )}
                                                </>
                                            )}
                                        </div>

                                        <button
                                            onClick={handleContinueToTime}
                                            disabled={!consultationData.date}
                                            className="
                                    w-full py-3.5 rounded-2xl font-medium tracking-wide
                                    bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]
                                    hover:opacity-90 transition-all duration-200
                                    disabled:opacity-40 disabled:cursor-not-allowed
                                    flex items-center justify-center gap-2
                                    shadow-lg shadow-[hsl(var(--primary)/0.15)]
                                    font-display
                                "
                                        >
                                            {consultationData.date ? (
                                                <>
                                                    {t('consultation.calendar.continue', 'Dalej')} -{' '}
                                                    {formatFullDate(consultationData.date)}
                                                    <ArrowRight size={17} />
                                                </>
                                            ) : (
                                                t(
                                                    'consultation.calendar.selectPrompt',
                                                    'Wybierz datę aby kontynuować'
                                                )
                                            )}
                                        </button>
                                    </motion.div>
                                )}

                                {/* Step 3: Time Slot Selection */}
                                {step === 'time' && (
                                    <motion.div
                                        key="time"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                    >
                                        <button
                                            onClick={() => setStep('calendar')}
                                            className="flex items-center gap-1 text-[hsl(var(--primary))] text-sm mb-5 hover:opacity-80 transition-opacity tracking-wide"
                                        >
                                            <ChevronLeft size={15} />{' '}
                                            {t('consultation.time.changeDate', 'Zmień datę')}
                                        </button>

                                        <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                                            {t('consultation.time.selectTime', 'Wybierz godzinę')}
                                        </h2>
                                        <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                                            {getSelectedStaff()?.name} •{' '}
                                            {formatFullDate(consultationData.date)}
                                        </p>

                                        <div className="mb-8">
                                            {loadingSlots ? (
                                                <div className="flex justify-center py-12">
                                                    <div className="relative w-10 h-10">
                                                        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[hsl(var(--primary))] animate-spin" />
                                                        <div className="absolute inset-1 rounded-full border border-[hsl(var(--border))]" />
                                                    </div>
                                                </div>
                                            ) : availableSlots.length === 0 ? (
                                                <p className="text-center text-[hsl(var(--muted-foreground))] py-8 text-sm tracking-wide">
                                                    {t(
                                                        'consultation.time.noSlots',
                                                        'Brak dostępnych godzin w tym dniu.'
                                                    )}
                                                </p>
                                            ) : (
                                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                                    {availableSlots.map((slot) => {
                                                        const isActive =
                                                            consultationData.time === slot.time;
                                                        return (
                                                            <button
                                                                key={slot.time}
                                                                onClick={() =>
                                                                    handleTimeSelect(slot.time)
                                                                }
                                                                className={`
                                                            relative py-2.5 px-3 rounded-xl text-center tabular-nums
                                                            transition-all duration-300 overflow-hidden group
                                                            ${
                                                                isActive
                                                                    ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_4px_15px_hsl(var(--primary)/0.4)] scale-105 z-10'
                                                                    : 'border border-[hsl(var(--border)/0.5)] text-[hsl(var(--foreground))] hover:border-[hsl(var(--primary)/0.4)] hover:shadow-[0_4px_12px_hsl(var(--primary)/0.08)] bg-[hsl(var(--card)/0.3)] backdrop-blur-sm'
                                                            }
                                                        `}
                                                            >
                                                                {/* Inner ambient glow on hover for inactive slots */}
                                                                {!isActive && (
                                                                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.05)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                                                )}
                                                                <span className="relative z-10 text-sm font-medium block">
                                                                    {slot.time}
                                                                </span>
                                                                <span className="relative z-10 block text-[10px] mt-0.5 opacity-70">
                                                                    - {slot.end_time}
                                                                </span>

                                                                {isActive && (
                                                                    <div className="absolute inset-0 rounded-xl border border-[hsl(var(--primary-foreground)/0.3)] shadow-[inset_0_0_8px_hsl(var(--primary-foreground)/0.2)] pointer-events-none" />
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={handleContinueToForm}
                                            disabled={!consultationData.time}
                                            className="
                                    w-full py-3.5 rounded-2xl font-medium tracking-wide
                                    bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]
                                    hover:opacity-90 transition-all duration-200
                                    disabled:opacity-40 disabled:cursor-not-allowed
                                    flex items-center justify-center gap-2
                                    shadow-lg shadow-[hsl(var(--primary)/0.15)]
                                    font-display
                                "
                                        >
                                            {consultationData.time ? (
                                                <>
                                                    {t(
                                                        'consultation.time.continue',
                                                        'Dalej - Podaj swoje dane'
                                                    )}
                                                    <ArrowRight size={17} />
                                                </>
                                            ) : (
                                                t(
                                                    'consultation.time.selectPrompt',
                                                    'Wybierz godzinę aby kontynuować'
                                                )
                                            )}
                                        </button>
                                    </motion.div>
                                )}

                                {/* Step 4: Contact Form */}
                                {step === 'form' && (
                                    <motion.div
                                        key="form"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                    >
                                        <button
                                            onClick={() => setStep('time')}
                                            className="flex items-center gap-1 text-[hsl(var(--primary))] text-sm mb-5 hover:opacity-80 transition-opacity tracking-wide"
                                        >
                                            <ChevronLeft size={15} />{' '}
                                            {t('consultation.form.changeTime', 'Zmień godzinę')}
                                        </button>

                                        <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                                            {t('consultation.form.yourDetails')}
                                        </h2>
                                        <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                                            {getSelectedStaff()?.name} •{' '}
                                            {formatFullDate(consultationData.date)}{' '}
                                            {t('consultation.form.at')} {consultationData.time}
                                        </p>

                                        <form onSubmit={handleSubmit} className="space-y-4 mb-8">
                                            {error && (
                                                <div className="p-3 bg-[hsl(var(--error,0_84%_60%)/0.1)] border border-[hsl(var(--error,0_84%_60%)/0.2)] rounded-xl text-[hsl(var(--error,0_84%_60%))] text-sm">
                                                    {error}
                                                </div>
                                            )}

                                            <div className="group/input relative">
                                                <label className="block text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-1.5 pl-1">
                                                    {t('consultation.form.name')} *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={consultationData.name}
                                                    onChange={(e) =>
                                                        setConsultationData((prev) => ({
                                                            ...prev,
                                                            name: e.target.value,
                                                        }))
                                                    }
                                                    required
                                                    placeholder={t(
                                                        'consultation.form.namePlaceholder'
                                                    )}
                                                    className="w-full px-4 py-3 bg-[hsl(var(--secondary)/0.15)] backdrop-blur-md border border-[hsl(var(--border)/0.5)] focus:border-transparent focus:bg-[hsl(var(--secondary)/0.25)] focus:shadow-[0_0_20px_hsl(var(--primary)/0.15),inset_0_0_10px_hsl(var(--primary)/0.05)] rounded-xl outline-none transition-all duration-400 text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground)/0.5)]"
                                                />
                                            </div>

                                            <div className="group/input relative">
                                                <label className="block text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-1.5 pl-1">
                                                    {t('consultation.form.email')} *
                                                </label>
                                                <input
                                                    type="email"
                                                    value={consultationData.email}
                                                    onChange={(e) =>
                                                        setConsultationData((prev) => ({
                                                            ...prev,
                                                            email: e.target.value,
                                                        }))
                                                    }
                                                    required
                                                    placeholder={t(
                                                        'consultation.form.emailPlaceholder'
                                                    )}
                                                    className="w-full px-4 py-3 bg-[hsl(var(--secondary)/0.15)] backdrop-blur-md border border-[hsl(var(--border)/0.5)] focus:border-transparent focus:bg-[hsl(var(--secondary)/0.25)] focus:shadow-[0_0_20px_hsl(var(--primary)/0.15),inset_0_0_10px_hsl(var(--primary)/0.05)] rounded-xl outline-none transition-all duration-400 text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground)/0.5)]"
                                                />
                                            </div>

                                            <div className="group/input relative">
                                                <label className="block text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-1.5 pl-1">
                                                    {t('consultation.form.phone')} *
                                                </label>
                                                <input
                                                    type="tel"
                                                    value={consultationData.phone}
                                                    onChange={(e) =>
                                                        setConsultationData((prev) => ({
                                                            ...prev,
                                                            phone: e.target.value,
                                                        }))
                                                    }
                                                    required
                                                    placeholder={t(
                                                        'consultation.form.phonePlaceholder'
                                                    )}
                                                    className="w-full px-4 py-3 bg-[hsl(var(--secondary)/0.15)] backdrop-blur-md border border-[hsl(var(--border)/0.5)] focus:border-transparent focus:bg-[hsl(var(--secondary)/0.25)] focus:shadow-[0_0_20px_hsl(var(--primary)/0.15),inset_0_0_10px_hsl(var(--primary)/0.05)] rounded-xl outline-none transition-all duration-400 text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground)/0.5)]"
                                                />
                                            </div>

                                            <div className="group/input relative">
                                                <label className="block text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-1.5 pl-1">
                                                    {t('consultation.form.notes')}
                                                </label>
                                                <textarea
                                                    value={consultationData.notes}
                                                    onChange={(e) =>
                                                        setConsultationData((prev) => ({
                                                            ...prev,
                                                            notes: e.target.value,
                                                        }))
                                                    }
                                                    rows={3}
                                                    placeholder={t(
                                                        'consultation.form.notesPlaceholder'
                                                    )}
                                                    className="w-full px-4 py-3 bg-[hsl(var(--secondary)/0.15)] backdrop-blur-md border border-[hsl(var(--border)/0.5)] focus:border-transparent focus:bg-[hsl(var(--secondary)/0.25)] focus:shadow-[0_0_20px_hsl(var(--primary)/0.15),inset_0_0_10px_hsl(var(--primary)/0.05)] rounded-xl outline-none transition-all duration-400 resize-none text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground)/0.5)]"
                                                />
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={
                                                    loading ||
                                                    !consultationData.name ||
                                                    !consultationData.email ||
                                                    !consultationData.phone
                                                }
                                                className="
                                        w-full py-3.5 rounded-2xl font-medium tracking-wide mt-6
                                        bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]
                                        hover:opacity-90 transition-all duration-200
                                        disabled:opacity-40 disabled:cursor-not-allowed
                                        flex items-center justify-center gap-2
                                        shadow-lg shadow-[hsl(var(--primary)/0.15)]
                                        font-display
                                    "
                                            >
                                                {loading ? (
                                                    <div className="w-5 h-5 border-2 border-[hsl(var(--primary-foreground))] border-t-transparent rounded-full animate-spin" />
                                                ) : (
                                                    <>
                                                        {t('consultation.form.confirmBooking')}
                                                        <Check size={17} />
                                                    </>
                                                )}
                                            </button>
                                            {(!consultationData.name ||
                                                !consultationData.email ||
                                                !consultationData.phone) && (
                                                <p className="text-[11px] text-[hsl(var(--muted-foreground))] text-center mt-3 tracking-wide">
                                                    {t(
                                                        'consultation.form.fillRequired',
                                                        'Wypełnij wszystkie wymagane pola aby kontynuować'
                                                    )}
                                                </p>
                                            )}
                                        </form>
                                    </motion.div>
                                )}

                                {/* Step 5: Confirmation */}
                                {step === 'confirmation' && (
                                    <motion.div
                                        key="confirmation"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="text-center py-8"
                                    >
                                        <div className="relative w-24 h-24 mx-auto mb-8">
                                            <motion.div
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                transition={{
                                                    delay: 0.2,
                                                    type: 'spring',
                                                    stiffness: 200,
                                                }}
                                                className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary)/0.8)] rounded-full flex items-center justify-center shadow-[0_0_30px_hsl(var(--primary)/0.5)] z-10"
                                            >
                                                <Check
                                                    size={36}
                                                    className="text-[hsl(var(--primary-foreground))] drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
                                                    strokeWidth={3}
                                                />
                                            </motion.div>
                                            <motion.div
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1.5, opacity: 0 }}
                                                transition={{
                                                    delay: 0.3,
                                                    duration: 1.5,
                                                    repeat: Infinity,
                                                    repeatDelay: 1,
                                                }}
                                                className="absolute inset-0 border-2 border-[hsl(var(--primary)/0.6)] rounded-full z-0"
                                            />
                                            <motion.div
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 2, opacity: 0 }}
                                                transition={{
                                                    delay: 0.5,
                                                    duration: 2,
                                                    repeat: Infinity,
                                                    repeatDelay: 0.5,
                                                }}
                                                className="absolute inset-0 border border-[hsl(var(--primary)/0.3)] rounded-full z-0"
                                            />
                                        </div>

                                        <h2 className="text-2xl font-semibold text-[hsl(var(--foreground))] mb-2 font-display tracking-tight drop-shadow-sm">
                                            {t('consultation.confirmation.title')}
                                        </h2>
                                        <p className="text-base text-[hsl(var(--muted-foreground))] mb-8 leading-relaxed max-w-md mx-auto">
                                            {t('consultation.confirmation.message')}
                                        </p>

                                        <div className="rounded-2xl border border-[hsl(var(--border)/0.5)] bg-[hsl(var(--card)/var(--card-opacity,0.5))] backdrop-blur-md p-6 max-w-sm mx-auto shadow-xl relative overflow-hidden group mb-8 text-left">
                                            {/* Ambient inner glow */}
                                            <div className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--primary)/0.03)] to-transparent pointer-events-none" />
                                            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary)/0.3)] to-transparent" />

                                            <div className="text-center mb-6 pb-6 border-b border-[hsl(var(--border)/0.5)] relative z-10">
                                                <div className="text-[10px] text-[hsl(var(--muted-foreground))] mb-1.5 uppercase tracking-[0.2em] font-medium">
                                                    {t('consultation.confirmation.referenceNr')}
                                                </div>
                                                <div className="text-2xl font-mono font-semibold text-[hsl(var(--primary))] tracking-widest drop-shadow-[0_0_10px_hsl(var(--primary)/0.2)]">
                                                    {bookingId || 'AMC-XXX-YYY'}
                                                </div>
                                            </div>

                                            <div className="space-y-4 relative z-10">
                                                <div className="flex justify-between items-center pb-4 border-b border-[hsl(var(--border)/0.3)]">
                                                    <span className="text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))] font-medium">
                                                        {t('consultation.confirmation.date')}
                                                    </span>
                                                    <span className="text-sm font-medium text-[hsl(var(--foreground))] tracking-wide">
                                                        {formatFullDate(consultationData.date)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center pb-4 border-b border-[hsl(var(--border)/0.3)]">
                                                    <span className="text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))] font-medium">
                                                        {t('consultation.confirmation.time')}
                                                    </span>
                                                    <span className="text-sm font-medium text-[hsl(var(--foreground))] tabular-nums">
                                                        {consultationData.time}
                                                    </span>
                                                </div>
                                                {consultationData.staff_id &&
                                                    availableStaff.length > 0 && (
                                                        <div className="flex justify-between items-center pb-4 border-b border-[hsl(var(--border)/0.3)]">
                                                            <span className="text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))] font-medium">
                                                                {t(
                                                                    'consultation.confirmation.specialist',
                                                                    'Specjalista'
                                                                )}
                                                            </span>
                                                            <span className="text-sm font-medium text-[hsl(var(--foreground))] text-right tracking-wide">
                                                                {availableStaff.find(
                                                                    (s) =>
                                                                        s.id ===
                                                                        parseInt(
                                                                            consultationData.staff_id
                                                                        )
                                                                )?.name || 'N/A'}
                                                            </span>
                                                        </div>
                                                    )}
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[11px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))] font-medium">
                                                        {t('consultation.confirmation.contact')}
                                                    </span>
                                                    <span className="text-sm font-medium text-[hsl(var(--foreground))]">
                                                        {consultationData.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <Link
                                            href="/"
                                            className="
                                    inline-flex items-center justify-center gap-2
                                    px-8 py-3.5 rounded-2xl font-medium tracking-wide
                                    border flex-1 border-[hsl(var(--border))]
                                    text-[hsl(var(--foreground))]
                                    hover:border-[hsl(var(--primary)/0.4)] hover:bg-[hsl(var(--primary)/0.05)]
                                    transition-all duration-200 font-display
                                "
                                        >
                                            {t('consultation.confirmation.backHome')}
                                        </Link>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
