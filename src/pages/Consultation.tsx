import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Clock,
    User,
    Mail,
    Phone,
    Check,
    ArrowRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../services/adminApi';
import SectionIntroBackground from '../components/SectionIntroBackground';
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
            <div className="max-w-6xl mx-auto">
                {/* Header - 4 Layer Panel Style */}
                <section className="relative mb-12">
                    <SectionIntroBackground pageKey="consultation" />
                    <motion.div
                        className="relative group z-10"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{
                            scale: 1.01,
                            y: -2,
                            transition: { duration: 0.3, ease: 'easeOut' },
                        }}
                    >
                        {/* Layer 0: Beige glow (behind purple) */}
                        <div
                            className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                opacity: '0.18',
                            }}
                        />

                        {/* Layer 1: Glow effect */}
                        <div
                            className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                opacity: 'var(--glow-opacity, 0.35)',
                            }}
                        />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel */}
                        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                    {/* Layer 5: Inner Glass Panel */}
                                    <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3 text-center">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            {/* Title */}
                                            <h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
                                                <span className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('consultation.title')}
                                                </span>
                                            </h1>

                                            {/* Subtitle */}
                                            <p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
                                                <span className="text-black font-bold drop-shadow-sm">
                                                    {t('consultation.subtitle')}
                                                </span>
                                            </p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                            />
                                        </div>

                                        {/* Shimmer effect inside panel */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 1.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </section>

                {/* Progress Steps */}
                <div className="flex items-center justify-center mb-12 flex-wrap gap-y-2">
                    {[
                        {
                            key: 'specialist',
                            label: t('consultation.steps.specialist', 'Specjalista'),
                        },
                        { key: 'calendar', label: t('consultation.steps.date', 'Data') },
                        { key: 'time', label: t('consultation.steps.time', 'Godzina') },
                        { key: 'form', label: t('consultation.steps.data', 'Dane') },
                        {
                            key: 'confirmation',
                            label: t('consultation.steps.confirmation', 'Potwierdzenie'),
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
                        const isActive = step === stepItem.key;
                        const isCompleted = currentIdx > itemIdx;

                        return (
                            <div key={stepItem.key} className="flex items-center">
                                <div
                                    className={`flex items-center gap-2 ${isActive ? 'text-primary' : isCompleted ? 'text-primary/60' : 'text-gray-400'}`}
                                >
                                    <div
                                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold transition-all duration-300 ${
                                            isActive
                                                ? 'bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/30'
                                                : isCompleted
                                                  ? 'bg-primary/20 text-primary'
                                                  : 'bg-muted text-gray-500'
                                        }`}
                                    >
                                        {isCompleted ? <Check size={16} /> : i + 1}
                                    </div>
                                    <span className="hidden md:inline font-medium text-sm">
                                        {stepItem.label}
                                    </span>
                                </div>
                                {i < arr.length - 1 && (
                                    <div
                                        className={`w-6 sm:w-12 h-0.5 mx-1 sm:mx-2 transition-colors duration-300 ${isCompleted ? 'bg-primary/60' : 'bg-gray-200'}`}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>

                <AnimatePresence mode="wait">
                    {/* Step 1: Specialist Selection */}
                    {step === 'specialist' && (
                        <motion.div
                            key="specialist"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className="bg-gradient-to-r from-primary via-warm to-accent text-white px-6 py-5">
                                <h2 className="text-xl font-bold flex items-center gap-2 justify-center font-display">
                                    <User size={24} />
                                    {t('consultation.specialist.title', 'Wybierz specjalistę AMC')}
                                </h2>
                                <p className="text-white/80 mt-1 text-center">
                                    {t(
                                        'consultation.specialist.subtitle',
                                        'Wybierz lekarza, z którym chcesz się skonsultować'
                                    )}
                                </p>
                            </div>

                            <div className="p-6">
                                {loadingStaff ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                                        {t(
                                            'consultation.specialist.loading',
                                            'Ładowanie specjalistów...'
                                        )}
                                    </div>
                                ) : availableStaff.length === 0 ? (
                                    <div className="text-center py-12">
                                        <p className="text-red-600">
                                            {t(
                                                'consultation.specialist.noAvailable',
                                                'Brak dostępnych specjalistów. Prosimy spróbować później.'
                                            )}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid gap-4">
                                        {availableStaff.map((staffMember) => (
                                            <button
                                                key={staffMember.id}
                                                onClick={() =>
                                                    handleSpecialistSelect(String(staffMember.id))
                                                }
                                                className={`w-full p-4 rounded-xl border-2 transition-all duration-200 text-left flex items-center gap-4 ${
                                                    consultationData.staff_id ===
                                                    String(staffMember.id)
                                                        ? 'bg-gradient-to-r from-primary/10 to-accent/10 border-primary shadow-lg'
                                                        : 'bg-white border-gray-200 hover:border-primary/50 hover:bg-secondary/30'
                                                }`}
                                            >
                                                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-primary to-accent flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                                                    {staffMember.name.charAt(0)}
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-gray-900">
                                                        {staffMember.name}
                                                    </h3>
                                                    <p className="text-sm text-gray-600">
                                                        {staffMember.title}
                                                    </p>
                                                    {staffMember.specialization && (
                                                        <p className="text-xs text-primary mt-1">
                                                            {staffMember.specialization}
                                                        </p>
                                                    )}
                                                </div>
                                                {consultationData.staff_id ===
                                                    String(staffMember.id) && (
                                                    <Check className="text-primary" size={24} />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="px-6 pb-6">
                                <button
                                    onClick={handleContinueToCalendar}
                                    disabled={!consultationData.staff_id}
                                    className="w-full py-4 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl 
                                        hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
                                        disabled:hover:shadow-none flex items-center justify-center gap-2"
                                >
                                    {consultationData.staff_id ? (
                                        <>
                                            {t(
                                                'consultation.specialist.continue',
                                                'Dalej - Wybierz datę'
                                            )}
                                            <ArrowRight size={20} />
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
                            className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className="bg-gradient-to-r from-primary via-warm to-accent text-white px-6 py-5">
                                <button
                                    onClick={() => setStep('specialist')}
                                    className="flex items-center gap-1 text-white/80 hover:text-white mb-3 transition-colors"
                                >
                                    <ChevronLeft size={18} />{' '}
                                    {t(
                                        'consultation.calendar.changeSpecialist',
                                        'Zmień specjalistę'
                                    )}
                                </button>
                                <h2 className="text-xl font-bold flex items-center gap-2 font-display">
                                    <Calendar size={24} />
                                    {t('consultation.calendar.selectDate', 'Wybierz datę')}
                                </h2>
                                <p className="text-white/80 mt-1">
                                    {getSelectedStaff()?.name} - {getSelectedStaff()?.title}
                                </p>
                            </div>

                            <div className="p-6">
                                {/* Month Navigation */}
                                <div className="flex items-center justify-between mb-6">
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
                                        className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                                    >
                                        <ChevronLeft size={24} />
                                    </button>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        {currentMonth.toLocaleDateString(i18n.language, {
                                            month: 'long',
                                            year: 'numeric',
                                        })}
                                    </h3>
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
                                        className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                                    >
                                        <ChevronRight size={24} />
                                    </button>
                                </div>

                                {loadingDates ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                                        {t(
                                            'consultation.calendar.loading',
                                            'Ładowanie dostępnych dat...'
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        {/* Weekday Headers */}
                                        <div className="grid grid-cols-7 gap-1 mb-2">
                                            {['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'].map(
                                                (day) => (
                                                    <div
                                                        key={day}
                                                        className="text-center text-sm font-medium text-gray-500 py-2"
                                                    >
                                                        {day}
                                                    </div>
                                                )
                                            )}
                                        </div>

                                        {/* Calendar Grid */}
                                        <div className="grid grid-cols-7 gap-1">
                                            {getMonthDays().map((date, i) => {
                                                if (!date) {
                                                    return (
                                                        <div key={`empty-${i}`} className="p-3" />
                                                    );
                                                }

                                                const dateStr = date.toISOString().split('T')[0];
                                                const isAvailable = isDateAvailable(date);
                                                const isSelected =
                                                    consultationData.date === dateStr;
                                                const isToday =
                                                    date.toDateString() ===
                                                    new Date().toDateString();

                                                return (
                                                    <button
                                                        key={dateStr}
                                                        onClick={() =>
                                                            isAvailable && handleDateSelect(dateStr)
                                                        }
                                                        disabled={!isAvailable}
                                                        className={`p-3 rounded-xl text-center transition-all duration-200 ${
                                                            isSelected
                                                                ? 'bg-gradient-to-r from-primary to-accent text-white shadow-lg'
                                                                : isAvailable
                                                                  ? 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                                                                  : 'bg-gray-50 text-gray-300 cursor-not-allowed'
                                                        } ${isToday && !isSelected ? 'ring-2 ring-primary/30' : ''}`}
                                                    >
                                                        <span className="text-sm font-semibold">
                                                            {date.getDate()}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {availableDates.length === 0 && (
                                            <p className="text-center text-gray-500 mt-4">
                                                {t(
                                                    'consultation.calendar.noAvailableDates',
                                                    'Brak dostępnych terminów. Specjalista nie ma ustawionego harmonogramu.'
                                                )}
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>

                            <div className="px-6 pb-6">
                                <button
                                    onClick={handleContinueToTime}
                                    disabled={!consultationData.date}
                                    className="w-full py-4 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl 
                                        hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
                                        disabled:hover:shadow-none flex items-center justify-center gap-2"
                                >
                                    {consultationData.date ? (
                                        <>
                                            {t('consultation.calendar.continue', 'Dalej')} -{' '}
                                            {formatFullDate(consultationData.date)}
                                            <ArrowRight size={20} />
                                        </>
                                    ) : (
                                        t(
                                            'consultation.calendar.selectPrompt',
                                            'Wybierz datę aby kontynuować'
                                        )
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Step 3: Time Slot Selection */}
                    {step === 'time' && (
                        <motion.div
                            key="time"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className="bg-gradient-to-r from-primary via-warm to-accent text-white px-6 py-5">
                                <button
                                    onClick={() => setStep('calendar')}
                                    className="flex items-center gap-1 text-white/80 hover:text-white mb-3 transition-colors"
                                >
                                    <ChevronLeft size={18} />{' '}
                                    {t('consultation.time.changeDate', 'Zmień datę')}
                                </button>
                                <h2 className="text-xl font-bold flex items-center gap-2 font-display">
                                    <Clock size={24} />
                                    {t('consultation.time.selectTime', 'Wybierz godzinę')}
                                </h2>
                                <p className="text-white/80 mt-1">
                                    {getSelectedStaff()?.name} •{' '}
                                    {formatFullDate(consultationData.date)}
                                </p>
                            </div>

                            <div className="p-6">
                                {loadingSlots ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                                        {t(
                                            'consultation.time.loading',
                                            'Ładowanie dostępnych godzin...'
                                        )}
                                    </div>
                                ) : availableSlots.length === 0 ? (
                                    <div className="text-center py-12">
                                        <p className="text-gray-500">
                                            {t(
                                                'consultation.time.noSlots',
                                                'Brak dostępnych godzin w tym dniu.'
                                            )}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                                        {availableSlots.map((slot) => {
                                            const isSelected = consultationData.time === slot.time;
                                            return (
                                                <button
                                                    key={slot.time}
                                                    onClick={() => handleTimeSelect(slot.time)}
                                                    className={`p-4 rounded-xl text-center transition-all duration-200 ${
                                                        isSelected
                                                            ? 'bg-gradient-to-r from-primary to-accent text-white shadow-lg scale-105'
                                                            : 'bg-white border-2 border-gray-200 hover:border-primary/50 hover:bg-secondary/30'
                                                    }`}
                                                >
                                                    <span className="text-lg font-semibold">
                                                        {slot.time}
                                                    </span>
                                                    <span className="block text-xs mt-1 opacity-70">
                                                        - {slot.end_time}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="px-6 pb-6">
                                <button
                                    onClick={handleContinueToForm}
                                    disabled={!consultationData.time}
                                    className="w-full py-4 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl 
                                        hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
                                        disabled:hover:shadow-none flex items-center justify-center gap-2"
                                >
                                    {consultationData.time ? (
                                        <>
                                            {t(
                                                'consultation.time.continue',
                                                'Dalej - Podaj swoje dane'
                                            )}
                                            <ArrowRight size={20} />
                                        </>
                                    ) : (
                                        t(
                                            'consultation.time.selectPrompt',
                                            'Wybierz godzinę aby kontynuować'
                                        )
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Step 4: Contact Form */}
                    {step === 'form' && (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="max-w-xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className="bg-gradient-to-r from-primary via-warm to-accent text-white px-6 py-5">
                                <button
                                    onClick={() => setStep('time')}
                                    className="flex items-center gap-1 text-white/80 hover:text-white mb-3 transition-colors"
                                >
                                    <ChevronLeft size={18} />{' '}
                                    {t('consultation.form.changeTime', 'Zmień godzinę')}
                                </button>
                                <h2 className="text-xl font-bold font-display">
                                    {t('consultation.form.yourDetails')}
                                </h2>
                                <p className="text-white/80 mt-1">
                                    {getSelectedStaff()?.name} •{' '}
                                    {formatFullDate(consultationData.date)}{' '}
                                    {t('consultation.form.at')} {consultationData.time}
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-5">
                                {error && (
                                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                                        {error}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        <User className="inline mr-2 text-primary" size={16} />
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
                                        placeholder={t('consultation.form.namePlaceholder')}
                                        className="w-full px-4 py-3 border-2 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        <Mail className="inline mr-2 text-primary" size={16} />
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
                                        placeholder={t('consultation.form.emailPlaceholder')}
                                        className="w-full px-4 py-3 border-2 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        <Phone className="inline mr-2 text-primary" size={16} />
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
                                        placeholder={t('consultation.form.phonePlaceholder')}
                                        className="w-full px-4 py-3 border-2 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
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
                                        placeholder={t('consultation.form.notesPlaceholder')}
                                        className="w-full px-4 py-3 border-2 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none"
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
                                    className="w-full py-4 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl 
                    hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            {t('consultation.form.confirmBooking')}
                                            <Check size={20} />
                                        </>
                                    )}
                                </button>
                                {(!consultationData.name ||
                                    !consultationData.email ||
                                    !consultationData.phone) && (
                                    <p className="text-sm text-gray-500 text-center">
                                        {t(
                                            'consultation.form.fillRequired',
                                            'Wypełnij wszystkie wymagane pola aby kontynuować'
                                        )}
                                    </p>
                                )}
                            </form>
                        </motion.div>
                    )}

                    {/* Step 3: Confirmation */}
                    {step === 'confirmation' && (
                        <motion.div
                            key="confirmation"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="max-w-lg mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden text-center p-8"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                                className="w-20 h-20 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-200"
                            >
                                <Check className="text-white" size={40} />
                            </motion.div>

                            <h2 className="text-3xl font-bold text-gray-900 mb-3 font-display">
                                {t('consultation.confirmation.title')}
                            </h2>
                            <p className="text-gray-600 mb-8">
                                {t('consultation.confirmation.message')}
                            </p>

                            <div className="bg-gradient-to-r from-secondary/50 to-primary/5 rounded-2xl p-6 mb-8">
                                <div className="grid grid-cols-2 gap-4 text-left">
                                    <div>
                                        <p className="text-sm text-gray-500">
                                            {t('consultation.confirmation.date')}
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {formatFullDate(consultationData.date)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">
                                            {t('consultation.confirmation.time')}
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {consultationData.time}
                                        </p>
                                    </div>
                                    {consultationData.staff_id && availableStaff.length > 0 && (
                                        <div className="col-span-2">
                                            <p className="text-sm text-gray-500">
                                                {t(
                                                    'consultation.confirmation.specialist',
                                                    'Specjalista'
                                                )}
                                            </p>
                                            <p className="font-semibold text-gray-900">
                                                {availableStaff.find(
                                                    (s) =>
                                                        s.id === parseInt(consultationData.staff_id)
                                                )?.name || 'N/A'}
                                            </p>
                                        </div>
                                    )}
                                    <div className="col-span-2">
                                        <p className="text-sm text-gray-500">
                                            {t('consultation.confirmation.contact')}
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {consultationData.email}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <a
                                href="/"
                                className="inline-block px-8 py-3 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl 
                  hover:shadow-lg hover:shadow-primary/30 transition-all duration-300"
                            >
                                {t('consultation.confirmation.backHome')}
                            </a>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
