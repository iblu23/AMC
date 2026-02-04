import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock, User, Mail, Phone, Check, ArrowRight } from 'lucide-react';
import { adminApi } from '../services/adminApi';

type BookingStep = 'calendar' | 'form' | 'confirmation';

interface ConsultationData {
    date: string;
    time: string;
    name: string;
    email: string;
    phone: string;
    notes: string;
}

// Days of the week (Mon-Fri)
const WEEKDAY_SHORT = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt'];

interface TimeSlot {
    time: string;
    end_time: string;
    available: boolean;
}

export default function Consultation() {
    const [step, setStep] = useState<BookingStep>('calendar');
    const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const diff = dayOfWeek === 0 ? 1 : dayOfWeek === 6 ? 2 : (dayOfWeek === 1 ? 0 : 1 - dayOfWeek);
        const monday = new Date(today);
        monday.setDate(today.getDate() + diff);
        monday.setHours(0, 0, 0, 0);
        return monday;
    });

    const [consultationData, setConsultationData] = useState<ConsultationData>({
        date: '',
        time: '',
        name: '',
        email: '',
        phone: '',
        notes: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [availableSlots, setAvailableSlots] = useState<Record<string, TimeSlot[]>>({});
    const [loadingSlots, setLoadingSlots] = useState(false);

    // Get the dates for the current week (Mon-Fri)
    const weekDates = useMemo(() => {
        return Array.from({ length: 5 }, (_, i) => {
            const date = new Date(currentWeekStart);
            date.setDate(currentWeekStart.getDate() + i);
            return date;
        });
    }, [currentWeekStart]);

    const navigateWeek = (direction: 'prev' | 'next') => {
        setCurrentWeekStart(prev => {
            const newDate = new Date(prev);
            newDate.setDate(prev.getDate() + (direction === 'next' ? 7 : -7));
            return newDate;
        });
    };

    // Fetch available slots for all dates in the current week
    useEffect(() => {
        const fetchSlotsForWeek = async () => {
            setLoadingSlots(true);
            const slotsMap: Record<string, TimeSlot[]> = {};

            for (const date of weekDates) {
                const dateStr = date.toISOString().split('T')[0];
                try {
                    const response = await adminApi.getAvailableSlots(dateStr);
                    slotsMap[dateStr] = response.data || [];
                } catch (err) {
                    console.error(`Failed to load slots for ${dateStr}:`, err);
                    slotsMap[dateStr] = [];
                }
            }

            setAvailableSlots(slotsMap);
            setLoadingSlots(false);
        };

        fetchSlotsForWeek();
    }, [weekDates]);

    const isSlotAvailable = (date: Date, time: string) => {
        const dateStr = date.toISOString().split('T')[0];
        const slots = availableSlots[dateStr] || [];
        return slots.some(slot => slot.time === time);
    };

    const isSlotDisabled = (date: Date, time: string) => {
        return !isSlotAvailable(date, time);
    };

    const isSlotSelected = (date: Date, time: string) => {
        return consultationData.date === date.toISOString().split('T')[0] &&
            consultationData.time === time;
    };

    const handleSlotSelect = (date: Date, time: string) => {
        if (isSlotDisabled(date, time)) return;

        setConsultationData(prev => ({
            ...prev,
            date: date.toISOString().split('T')[0],
            time,
        }));
    };

    const getTimeSlotsForDate = (date: Date): string[] => {
        const dateStr = date.toISOString().split('T')[0];
        const slots = availableSlots[dateStr] || [];
        return slots.map(slot => slot.time);
    };

    const handleContinue = () => {
        if (consultationData.date && consultationData.time) {
            setStep('form');
        }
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
            });

            if (response.success) {
                setStep('confirmation');
            } else {
                throw new Error(response.error || 'Failed to submit');
            }
        } catch (err) {
            console.error('Consultation booking error:', err);
            const errorMessage = err instanceof Error ? err.message : 'Wystąpił błąd podczas wysyłania. Spróbuj ponownie.';
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
    };

    const formatFullDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('pl-PL', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    return (
        <div className="min-h-screen py-20 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 bg-clip-text text-transparent mb-4">
                        Umów się na konsultację
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Wybierz dogodny termin na bezpłatną konsultację. Nasi specjaliści pomogą dopasować zabieg do Twoich potrzeb.
                    </p>
                </motion.div>

                {/* Progress Steps */}
                <div className="flex items-center justify-center mb-12">
                    {['Termin', 'Dane', 'Potwierdzenie'].map((label, i) => (
                        <div key={label} className="flex items-center">
                            <div className={`flex items-center gap-2 ${i === 0 && step === 'calendar' ? 'text-purple-600' :
                                i === 1 && step === 'form' ? 'text-purple-600' :
                                    i === 2 && step === 'confirmation' ? 'text-purple-600' :
                                        ['calendar', 'form', 'confirmation'].indexOf(step) > i ? 'text-purple-400' : 'text-gray-400'
                                }`}>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${(i === 0 && step === 'calendar') ||
                                    (i === 1 && step === 'form') ||
                                    (i === 2 && step === 'confirmation')
                                    ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-lg shadow-purple-300'
                                    : ['calendar', 'form', 'confirmation'].indexOf(step) > i
                                        ? 'bg-purple-200 text-purple-700'
                                        : 'bg-gray-200 text-gray-500'
                                    }`}>
                                    {['calendar', 'form', 'confirmation'].indexOf(step) > i ? <Check size={18} /> : i + 1}
                                </div>
                                <span className="hidden sm:inline font-medium">{label}</span>
                            </div>
                            {i < 2 && <div className={`w-12 sm:w-20 h-0.5 mx-2 transition-colors duration-300 ${['calendar', 'form', 'confirmation'].indexOf(step) > i ? 'bg-purple-400' : 'bg-gray-200'
                                }`} />}
                        </div>
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {/* Step 1: Calendar Grid */}
                    {step === 'calendar' && (
                        <motion.div
                            key="calendar"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            {/* Week Navigation */}
                            <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white px-6 py-5">
                                <div className="flex items-center justify-between">
                                    <button
                                        onClick={() => navigateWeek('prev')}
                                        className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                                    >
                                        <ChevronLeft size={24} />
                                    </button>
                                    <div className="text-center">
                                        <h2 className="text-xl font-bold flex items-center gap-2 justify-center">
                                            <Calendar size={24} />
                                            Wybierz termin
                                        </h2>
                                        <p className="text-purple-100 mt-1">
                                            {formatDate(weekDates[0])} - {formatDate(weekDates[4])}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => navigateWeek('next')}
                                        className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                                    >
                                        <ChevronRight size={24} />
                                    </button>
                                </div>
                            </div>

                            {/* Calendar Grid */}
                            <div className="p-4 md:p-6 overflow-x-auto">
                                <div className="min-w-[600px]">
                                    {/* Header Row - Days */}
                                    <div className="grid grid-cols-6 gap-2 mb-4">
                                        <div className="flex items-center justify-center text-gray-500 font-medium p-3">
                                            <Clock size={18} className="mr-2" />
                                            Godzina
                                        </div>
                                        {weekDates.map((date, i) => (
                                            <div
                                                key={date.toISOString()}
                                                className={`text-center p-3 rounded-xl transition-all ${date.toDateString() === new Date().toDateString()
                                                    ? 'bg-purple-100 text-purple-700'
                                                    : 'bg-gray-50'
                                                    }`}
                                            >
                                                <div className="font-semibold text-gray-900">{WEEKDAY_SHORT[i]}</div>
                                                <div className="text-2xl font-bold">{date.getDate()}</div>
                                                <div className="text-xs text-gray-500">
                                                    {date.toLocaleDateString('pl-PL', { month: 'short' })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Time Slots Grid */}
                                    <div className="space-y-2">
                                        {loadingSlots ? (
                                            <div className="text-center py-8 text-gray-500">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
                                                Ładowanie dostępnych terminów...
                                            </div>
                                        ) : (
                                            // Get all unique time slots across all days
                                            Array.from(new Set(
                                                weekDates.flatMap(date => getTimeSlotsForDate(date))
                                            )).sort().map((time: string) => (
                                                <div key={time} className="grid grid-cols-6 gap-2">
                                                    <div className="flex items-center justify-center text-gray-600 font-medium bg-gray-50 rounded-xl p-2">
                                                        {time}
                                                    </div>
                                                    {weekDates.map(date => {
                                                        const disabled = isSlotDisabled(date, time);
                                                        const selected = isSlotSelected(date, time);

                                                        return (
                                                            <button
                                                                key={`${date.toISOString()}-${time}`}
                                                                onClick={() => handleSlotSelect(date, time)}
                                                                disabled={disabled}
                                                                className={`p-3 rounded-xl border-2 transition-all duration-200 ${disabled
                                                                    ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                                                                    : selected
                                                                        ? 'bg-gradient-to-r from-purple-600 to-pink-500 border-transparent text-white shadow-lg shadow-purple-300 scale-105'
                                                                        : 'bg-white border-gray-200 hover:border-purple-400 hover:bg-purple-50 hover:scale-102'
                                                                    }`}
                                                            >
                                                                {disabled ? (
                                                                    <span className="text-xs">Niedostępne</span>
                                                                ) : selected ? (
                                                                    <Check size={18} className="mx-auto" />
                                                                ) : (
                                                                    <span className="text-sm font-medium text-gray-700">Dostępne</span>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Continue Button */}
                            <div className="px-6 pb-6">
                                <button
                                    onClick={handleContinue}
                                    disabled={!consultationData.date || !consultationData.time}
                                    className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold rounded-xl 
                    hover:shadow-lg hover:shadow-purple-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
                    disabled:hover:shadow-none flex items-center justify-center gap-2"
                                >
                                    {consultationData.date && consultationData.time ? (
                                        <>
                                            Kontynuuj - {formatFullDate(consultationData.date)} o {consultationData.time}
                                            <ArrowRight size={20} />
                                        </>
                                    ) : (
                                        'Wybierz termin aby kontynuować'
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* Step 2: Contact Form */}
                    {step === 'form' && (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="max-w-xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white px-6 py-5">
                                <button
                                    onClick={() => setStep('calendar')}
                                    className="flex items-center gap-1 text-purple-100 hover:text-white mb-3 transition-colors"
                                >
                                    <ChevronLeft size={18} /> Zmień termin
                                </button>
                                <h2 className="text-xl font-bold">Twoje dane kontaktowe</h2>
                                <p className="text-purple-100 mt-1">
                                    {formatFullDate(consultationData.date)} o {consultationData.time}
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
                                        <User className="inline mr-2" size={16} />
                                        Imię i nazwisko *
                                    </label>
                                    <input
                                        type="text"
                                        value={consultationData.name}
                                        onChange={(e) => setConsultationData(prev => ({ ...prev, name: e.target.value }))}
                                        required
                                        placeholder="Jan Kowalski"
                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        <Mail className="inline mr-2" size={16} />
                                        Adres email *
                                    </label>
                                    <input
                                        type="email"
                                        value={consultationData.email}
                                        onChange={(e) => setConsultationData(prev => ({ ...prev, email: e.target.value }))}
                                        required
                                        placeholder="jan@example.com"
                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        <Phone className="inline mr-2" size={16} />
                                        Numer telefonu *
                                    </label>
                                    <input
                                        type="tel"
                                        value={consultationData.phone}
                                        onChange={(e) => setConsultationData(prev => ({ ...prev, phone: e.target.value }))}
                                        required
                                        placeholder="+48 123 456 789"
                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Dodatkowe informacje (opcjonalnie)
                                    </label>
                                    <textarea
                                        value={consultationData.notes}
                                        onChange={(e) => setConsultationData(prev => ({ ...prev, notes: e.target.value }))}
                                        rows={3}
                                        placeholder="Opisz czego szukasz lub jakie masz pytania..."
                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold rounded-xl 
                    hover:shadow-lg hover:shadow-purple-300 transition-all duration-300 disabled:opacity-70 
                    flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            Potwierdź rezerwację
                                            <Check size={20} />
                                        </>
                                    )}
                                </button>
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

                            <h2 className="text-3xl font-bold text-gray-900 mb-3">
                                Rezerwacja potwierdzona!
                            </h2>
                            <p className="text-gray-600 mb-8">
                                Dziękujemy za umówienie się na konsultację. Wkrótce otrzymasz potwierdzenie na adres email.
                            </p>

                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-6 mb-8">
                                <div className="grid grid-cols-2 gap-4 text-left">
                                    <div>
                                        <p className="text-sm text-gray-500">Data</p>
                                        <p className="font-semibold text-gray-900">{formatFullDate(consultationData.date)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">Godzina</p>
                                        <p className="font-semibold text-gray-900">{consultationData.time}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-sm text-gray-500">Kontakt</p>
                                        <p className="font-semibold text-gray-900">{consultationData.email}</p>
                                    </div>
                                </div>
                            </div>

                            <a
                                href="/"
                                className="inline-block px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold rounded-xl 
                  hover:shadow-lg hover:shadow-purple-300 transition-all duration-300"
                            >
                                Wróć na stronę główną
                            </a>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
