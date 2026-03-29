'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    CalendarDays,
    CheckCircle2,
    Sparkles,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────
export interface BookingCalendarProps {
    /** Called when a date + time is confirmed */
    onBookingConfirmed?: (date: Date, time: string) => void;
    /** Map of ISO date strings ("YYYY-MM-DD") to available time strings */
    availableSlots?: Record<string, string[]>;
    /** Override month start (defaults to today) */
    initialMonth?: Date;
    selectedDate?: Date | null;
    currentMonth?: Date;
    onDateChange?: (date: Date) => void;
    onMonthChange?: (month: Date) => void;
    timeSlots?: string[];
    onTimeSelect?: (time: string) => void;
    showHeader?: boolean;
    showConfirmationState?: boolean;
    allowDateSelectionWithoutAvailability?: boolean;
    className?: string;
}

type CalendarPhase = 'date' | 'time' | 'confirmed';

// ─── Helpers ────────────────────────────────────────────
const DAY_LABELS = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'] as const;

const MONTH_NAMES: Record<number, string> = {
    0: 'Styczeń',
    1: 'Luty',
    2: 'Marzec',
    3: 'Kwiecień',
    4: 'Maj',
    5: 'Czerwiec',
    6: 'Lipiec',
    7: 'Sierpień',
    8: 'Wrzesień',
    9: 'Październik',
    10: 'Listopad',
    11: 'Grudzień',
};

/** Build the DEFAULT 5-day rolling schedule (Mon–Sat, no Sundays) */
function buildDefaultSlots(): Record<string, string[]> {
    const slots: Record<string, string[]> = {};
    const startTimes = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let d = 1; d <= 60; d++) {
        const date = new Date(today);
        date.setDate(today.getDate() + d);
        if (date.getDay() === 0) continue; // no Sundays
        const key = date.toISOString().split('T')[0];
        // Randomly thin out some days for realism
        const available = startTimes.filter((_, i) => i % 3 !== 1 || d % 2 === 0);
        slots[key] = available;
    }
    return slots;
}

function getDaysInMonth(date: Date): (Date | null)[] {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const days: (Date | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= lastDate; i++) {
        days.push(new Date(year, month, i));
    }
    return days;
}

function toDateKey(d: Date) {
    return d.toISOString().split('T')[0];
}

function formatLongDate(d: Date) {
    return d.toLocaleDateString('pl-PL', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

// ─── Sub-components ─────────────────────────────────────

/** Thin animated ornament line */
const Ornament = () => (
    <div className="flex items-center gap-3 mb-1">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-beige-richest/40 to-transparent" />
        <Sparkles size={10} className="text-beige-richest/60" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-beige-richest/40 to-transparent" />
    </div>
);

/** Animated phase badge at the top */
const PhaseBadge = ({ phase }: { phase: CalendarPhase }) => {
    const labels: Record<CalendarPhase, string> = {
        date: 'Wybierz datę',
        time: 'Wybierz godzinę',
        confirmed: 'Wizyta zarezerwowana',
    };
    return (
        <motion.span
            key={phase}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] font-medium text-beige-richest/80 bg-beige-richest/8 border border-beige-richest/20 rounded-full px-3 py-1"
        >
            {phase === 'confirmed' ? (
                <CheckCircle2 size={10} className="text-beige-richest" />
            ) : (
                <CalendarDays size={10} />
            )}
            {labels[phase]}
        </motion.span>
    );
};

/** Nav arrow button for month paging */
const NavArrow = ({ dir, onClick }: { dir: 'prev' | 'next'; onClick: () => void }) => (
    <button
        onClick={onClick}
        aria-label={dir === 'prev' ? 'Poprzedni miesiąc' : 'Następny miesiąc'}
        className="
            w-9 h-9 rounded-full flex items-center justify-center
            text-muted-foreground border border-border/40
            fine-pointer:hover:border-beige-richest/50 fine-pointer:hover:text-beige-richest
            fine-pointer:hover:bg-beige-richest/5 fine-pointer:hover:shadow-[0_0_12px_rgba(206,162,119,0.15)]
            active:scale-95 transition-all duration-motion-micro ease-motion-standard motion-reduce:transition-none
        "
    >
        {dir === 'prev' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
    </button>
);

// ─── BookingCalendar ─────────────────────────────────────

export default function BookingCalendar({
    onBookingConfirmed,
    availableSlots: slotsProp,
    initialMonth,
    selectedDate: selectedDateProp,
    currentMonth: currentMonthProp,
    onDateChange,
    onMonthChange,
    timeSlots,
    onTimeSelect,
    showHeader = true,
    showConfirmationState = true,
    allowDateSelectionWithoutAvailability = false,
    className = '',
}: BookingCalendarProps) {
    const slots = useMemo(() => slotsProp ?? buildDefaultSlots(), [slotsProp]);

    const [phase, setPhase] = useState<CalendarPhase>('date');
    const [internalCurrentMonth, setInternalCurrentMonth] = useState<Date>(
        initialMonth ?? new Date()
    );
    const [internalSelectedDate, setInternalSelectedDate] = useState<Date | null>(null);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);

    const currentMonth = currentMonthProp ?? internalCurrentMonth;
    const selectedDate = selectedDateProp ?? internalSelectedDate;

    const today = useMemo(() => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }, []);

    const calendarDays = useMemo(() => getDaysInMonth(currentMonth), [currentMonth]);

    const prevMonth = useCallback(() => {
        const nextMonthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
        onMonthChange?.(nextMonthDate);
        setInternalCurrentMonth(nextMonthDate);
    }, [currentMonth, onMonthChange]);

    const nextMonth = useCallback(() => {
        const nextMonthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
        onMonthChange?.(nextMonthDate);
        setInternalCurrentMonth(nextMonthDate);
    }, [currentMonth, onMonthChange]);

    const handleDateSelect = useCallback(
        (date: Date) => {
            setInternalSelectedDate(date);
            onDateChange?.(date);
            setSelectedTime(null);
            setPhase('time');
        },
        [onDateChange]
    );

    const handleTimeSelect = useCallback(
        (time: string) => {
            setSelectedTime(time);
            onTimeSelect?.(time);
            if (showConfirmationState) {
                setPhase('confirmed');
            }
            if (selectedDate) onBookingConfirmed?.(selectedDate, time);
        },
        [onTimeSelect, showConfirmationState, selectedDate, onBookingConfirmed]
    );

    const handleReset = useCallback(() => {
        setInternalSelectedDate(null);
        setSelectedTime(null);
        setPhase('date');
    }, []);

    const handleBackToDate = useCallback(() => {
        setSelectedTime(null);
        setPhase('date');
    }, []);

    const todayKey = toDateKey(today);
    const selectedKey = selectedDate ? toDateKey(selectedDate) : null;
    const timeSlotsForDate =
        timeSlots ?? (selectedDate ? (slots[toDateKey(selectedDate)] ?? []) : []);

    // ── Render ──
    return (
        <div className={`w-full ${className}`}>
            {/* ── Outer glass shell ─────────────────────────────── */}
            <div
                className="
                    relative rounded-3xl overflow-hidden
                    border border-beige-richest/35
                    bg-gradient-to-br from-[hsl(var(--beige-lightest)/0.9)] via-[hsl(var(--beige-cashmere)/0.42)] to-[hsl(var(--beige-pearl)/0.5)]
                    glass-engine
                    shadow-[0_32px_64px_-12px_rgba(45,32,44,0.12),0_16px_32px_-8px_rgba(45,32,44,0.08),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-1px_0_rgba(255,255,255,0.2)]
                "
            >
                {/* ── Ambient background glows ── */}
                <div
                    className="absolute -top-12 -left-12 w-56 h-56 rounded-full blur-3xl pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(206,162,119,0.12) 0%, transparent 70%)',
                    }}
                />
                <div
                    className="absolute -bottom-16 -right-16 w-72 h-72 rounded-full blur-3xl pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(206,162,119,0.09) 0%, transparent 65%)',
                    }}
                />
                <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] rounded-full blur-[80px] pointer-events-none opacity-40"
                    style={{
                        background:
                            'radial-gradient(ellipse, rgba(165,143,164,0.06) 0%, transparent 60%)',
                    }}
                />

                {/* ── Inner layout: header + two columns ── */}
                <div className="relative z-10 p-6 sm:px-10 sm:py-8 lg:px-10 lg:py-9">
                    {showHeader && (
                        <>
                            <div className="mb-8 text-center">
                                <Ornament />
                                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[hsl(var(--beige-ebony))] tracking-tight mb-2 mt-3">
                                    Zarezerwuj konsultację
                                </h2>
                                <p className="text-sm text-muted-foreground tracking-wide mb-4">
                                    Wybierz termin, który Ci odpowiada
                                </p>
                                <AnimatePresence mode="wait">
                                    <PhaseBadge key={phase} phase={phase} />
                                </AnimatePresence>
                            </div>

                            <div className="h-px w-full bg-gradient-to-r from-transparent via-beige-medium/40 to-transparent mb-8" />
                        </>
                    )}

                    {/* Body grid */}
                    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_320px] gap-7 md:gap-10 items-start">
                        {/* ── Left: Calendar ────────────────────── */}
                        <div className="min-w-0">
                            {/* Month navigation */}
                            <div className="flex items-center justify-between mb-6">
                                <NavArrow dir="prev" onClick={prevMonth} />
                                <AnimatePresence mode="wait">
                                    <motion.span
                                        key={`${currentMonth.getFullYear()}-${currentMonth.getMonth()}`}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                                        className="font-display font-semibold text-foreground tracking-tight text-base sm:text-lg capitalize"
                                    >
                                        {MONTH_NAMES[currentMonth.getMonth()]}{' '}
                                        {currentMonth.getFullYear()}
                                    </motion.span>
                                </AnimatePresence>
                                <NavArrow dir="next" onClick={nextMonth} />
                            </div>

                            {/* Day-of-week row */}
                            <div className="grid grid-cols-7 gap-1.5 mb-2">
                                {DAY_LABELS.map((label) => (
                                    <div
                                        key={label}
                                        className="text-center text-[9px] sm:text-[10px] uppercase tracking-[0.18em] font-semibold text-muted-foreground/60 py-1.5"
                                    >
                                        {label}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar grid */}
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={`${currentMonth.getFullYear()}-${currentMonth.getMonth()}`}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.98 }}
                                    transition={{ duration: 0.22, ease: 'easeOut' }}
                                    className="grid grid-cols-7 gap-1.5"
                                >
                                    {calendarDays.map((date, i) => {
                                        if (!date) return <div key={`empty-${i}`} />;

                                        const key = toDateKey(date);
                                        const isToday = key === todayKey;
                                        const isSelected = key === selectedKey;
                                        const isPast = date < today;
                                        const isDisabled = isPast || date.getDay() === 0;
                                        const hasSlots =
                                            !isDisabled &&
                                            (allowDateSelectionWithoutAvailability
                                                ? true
                                                : (slots[key]?.length ?? 0) > 0);

                                        return (
                                            <button
                                                key={key}
                                                disabled={isDisabled || !hasSlots}
                                                onClick={() => handleDateSelect(date)}
                                                className={[
                                                    'group relative h-11 sm:h-12 w-full rounded-xl flex flex-col items-center justify-center',
                                                    'text-sm sm:text-base font-medium transition-[transform,opacity,box-shadow,background-color,color] duration-motion-micro ease-motion-standard motion-reduce:transition-none select-none',
                                                    isSelected
                                                        ? 'bg-beige-richest text-[hsl(var(--beige-ebony))] border border-beige-richest/80 shadow-[0_6px_18px_rgba(var(--beige-richest-rgb),0.35)] scale-105 z-10'
                                                        : isToday && !isDisabled
                                                          ? 'bg-[hsl(var(--beige-cashmere)/0.6)] text-[hsl(var(--beige-ebony))] border border-beige-richest/50 fine-pointer:hover:bg-[hsl(var(--beige-cashmere)/0.8)] fine-pointer:hover:scale-105'
                                                          : isDisabled || !hasSlots
                                                            ? 'text-muted-foreground/25 cursor-not-allowed'
                                                            : 'text-[hsl(var(--beige-ebony))] fine-pointer:hover:bg-[hsl(var(--beige-cashmere)/0.55)] fine-pointer:hover:text-[hsl(var(--beige-ebony))] fine-pointer:hover:scale-105 fine-pointer:hover:shadow-[0_2px_10px_rgba(var(--beige-richest-rgb),0.22)]',
                                                ].join(' ')}
                                            >
                                                {/* Today ring */}
                                                {isToday && !isSelected && (
                                                    <span className="absolute inset-0 rounded-xl ring-1 ring-beige-richest/40 pointer-events-none" />
                                                )}

                                                {/* Selected inner highlight */}
                                                {isSelected && (
                                                    <span className="absolute inset-0 rounded-xl ring-1 ring-primary-foreground/25 shadow-[inset_0_0_8px_rgba(255,255,255,0.15)] pointer-events-none" />
                                                )}

                                                {/* Hover ambient glow for available dates */}
                                                {!isSelected && !isDisabled && hasSlots && (
                                                    <span className="absolute inset-0 rounded-xl bg-[radial-gradient(ellipse_at_center,rgba(206,162,119,0.08)_0%,transparent_70%)] opacity-0 fine-pointer:group-hover:opacity-100 transition-opacity duration-motion-micro ease-motion-standard motion-reduce:transition-none pointer-events-none" />
                                                )}

                                                <span className="relative z-10 leading-none">
                                                    {date.getDate()}
                                                </span>

                                                {/* Availability dot */}
                                                {hasSlots && !isSelected && !isDisabled && (
                                                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-beige-richest/50 fine-pointer:group-hover:bg-beige-richest/80 transition-colors duration-motion-micro ease-motion-standard motion-reduce:transition-none" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </motion.div>
                            </AnimatePresence>

                            {/* Legend */}
                            <div className="flex items-center gap-5 mt-5 pt-4 border-t border-transparent">
                                <LegendItem dot="bg-beige-richest/50" label="Dostępne terminy" />
                                <LegendItem dot="bg-beige-richest" label="Wybrana data" />
                                <LegendItem
                                    dot="ring-1 ring-beige-richest/40 bg-beige-richest/10"
                                    label="Dzisiaj"
                                />
                            </div>
                        </div>

                        {/* ── Right: Panel ──────────────────────── */}
                        <div className="w-full md:w-[320px] flex-shrink-0">
                            <AnimatePresence mode="wait">
                                {/* ─ No date selected ─ */}
                                {phase === 'date' && (
                                    <motion.div
                                        key="hint"
                                        initial={{ opacity: 0, x: 12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -12 }}
                                        transition={{ duration: 0.3, ease: 'easeOut' }}
                                        className="
                                            rounded-2xl border border-beige-medium/50 p-6
                                            bg-gradient-to-br from-[hsl(var(--beige-lightest)/0.86)] via-[hsl(var(--beige-cashmere)/0.34)] to-[hsl(var(--beige-pearl)/0.35)]
                                            glass-engine
                                        "
                                    >
                                        <p className="text-xs uppercase tracking-[0.18em] font-medium text-muted-foreground/60 mb-3">
                                            Jak to działa
                                        </p>
                                        <ol className="space-y-3">
                                            {[
                                                'Wybierz dostępną datę w kalendarzu',
                                                'Wybierz preferowaną godzinę',
                                                'Potwierdź rezerwację',
                                            ].map((step, i) => (
                                                <li key={i} className="flex items-start gap-3">
                                                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-beige-richest/20 border border-beige-richest/30 flex items-center justify-center text-[9px] font-bold text-beige-richest/80">
                                                        {i + 1}
                                                    </span>
                                                    <span className="text-sm text-[hsl(var(--beige-ebony)/0.82)] leading-snug">
                                                        {step}
                                                    </span>
                                                </li>
                                            ))}
                                        </ol>

                                        <div className="mt-5 pt-4 border-t border-transparent">
                                            <p className="text-[11px] text-muted-foreground/50 tracking-wide">
                                                Konsultacje dostępne Pon–Sob, 09:00–17:00
                                            </p>
                                        </div>
                                    </motion.div>
                                )}

                                {/* ─ Time selection panel ─ */}
                                {phase === 'time' && selectedDate && (
                                    <motion.div
                                        key="time"
                                        initial={{ opacity: 0, x: 12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -12 }}
                                        transition={{ duration: 0.3, ease: 'easeOut' }}
                                    >
                                        {/* Date summary bar */}
                                        <div
                                            className="
                                            rounded-2xl border border-beige-medium/50 p-4 mb-4
                                            bg-gradient-to-br from-[hsl(var(--beige-cashmere)/0.45)] via-beige-lightest/30 to-transparent
                                        "
                                        >
                                            <button
                                                onClick={handleBackToDate}
                                                className="flex items-center gap-1.5 text-[11px] text-[hsl(var(--beige-ebony)/0.7)] hover:text-[hsl(var(--beige-ebony))] mb-2 transition-colors duration-150 tracking-wide uppercase font-medium"
                                            >
                                                <ChevronLeft size={12} />
                                                Zmień datę
                                            </button>
                                            <div className="flex items-center gap-2">
                                                <CalendarDays
                                                    size={14}
                                                    className="text-beige-richest flex-shrink-0"
                                                />
                                                <p className="text-sm font-medium text-[hsl(var(--beige-ebony))] capitalize leading-snug">
                                                    {formatLongDate(selectedDate)}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Time slots */}
                                        <div
                                            className="
                                            rounded-2xl border border-beige-medium/50 p-5
                                            bg-gradient-to-br from-[hsl(var(--beige-lightest)/0.86)] via-[hsl(var(--beige-cashmere)/0.34)] to-[hsl(var(--beige-pearl)/0.35)]
                                            glass-engine
                                        "
                                        >
                                            <div className="flex items-center gap-2 mb-4">
                                                <Clock size={13} className="text-beige-richest" />
                                                <span className="text-xs uppercase tracking-[0.18em] font-semibold text-muted-foreground/70">
                                                    Dostępne godziny
                                                </span>
                                            </div>

                                            {timeSlotsForDate.length > 0 ? (
                                                <div className="grid grid-cols-2 gap-2">
                                                    {timeSlotsForDate.map((time, idx) => (
                                                        <motion.button
                                                            key={time}
                                                            initial={{ opacity: 0, y: 8 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{
                                                                delay: idx * 0.04,
                                                                duration: 0.25,
                                                                ease: 'easeOut',
                                                            }}
                                                            onClick={() => handleTimeSelect(time)}
                                                            className="
                                                                group relative py-2.5 rounded-xl
                                                                text-sm font-medium tabular-nums text-center
                                                                border border-beige-medium/55
                                                                bg-[hsl(var(--beige-lightest)/0.82)] glass-engine
                                                                text-[hsl(var(--beige-ebony))]
                                                                fine-pointer:hover:border-beige-richest/50
                                                                fine-pointer:hover:bg-[hsl(var(--beige-cashmere)/0.55)]
                                                                fine-pointer:hover:text-[hsl(var(--beige-ebony))]
                                                                fine-pointer:hover:shadow-[0_4px_14px_rgba(var(--beige-richest-rgb),0.22)]
                                                                fine-pointer:hover:scale-[1.03]
                                                                active:scale-[0.97]
                                                                transition-all duration-motion-micro ease-motion-standard motion-reduce:transition-none
                                                                overflow-hidden
                                                            "
                                                        >
                                                            <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(206,162,119,0.06)_0%,transparent_70%)] opacity-0 fine-pointer:group-hover:opacity-100 transition-opacity duration-motion-micro ease-motion-standard motion-reduce:transition-none pointer-events-none rounded-xl" />
                                                            <span className="relative z-10">
                                                                {time}
                                                            </span>
                                                        </motion.button>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="py-6 text-center">
                                                    <p className="text-sm text-muted-foreground/60 tracking-wide">
                                                        Brak wolnych terminów w tym dniu
                                                    </p>
                                                    <button
                                                        onClick={handleBackToDate}
                                                        className="mt-3 text-xs text-[hsl(var(--beige-ebony)/0.72)] fine-pointer:hover:text-[hsl(var(--beige-ebony))] underline underline-offset-2 transition-colors duration-motion-micro ease-motion-standard motion-reduce:transition-none"
                                                    >
                                                        Wybierz inny dzień
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}

                                {/* ─ Confirmed ─ */}
                                {showConfirmationState &&
                                    phase === 'confirmed' &&
                                    selectedDate &&
                                    selectedTime && (
                                        <motion.div
                                            key="confirmed"
                                            initial={{ opacity: 0, scale: 0.96, x: 12 }}
                                            animate={{ opacity: 1, scale: 1, x: 0 }}
                                            exit={{ opacity: 0, scale: 0.96, x: -12 }}
                                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                                            className="
                                            relative rounded-2xl overflow-hidden
                                            border border-beige-richest/30
                                            bg-gradient-to-br from-primary/8 via-primary/4 to-beige-richest/8
                                        "
                                        >
                                            {/* Top glow strip */}
                                            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-beige-richest/60 to-transparent" />

                                            <div className="p-6">
                                                {/* Icon */}
                                                <motion.div
                                                    initial={{ scale: 0.5, opacity: 0 }}
                                                    animate={{ scale: 1, opacity: 1 }}
                                                    transition={{
                                                        delay: 0.15,
                                                        duration: 0.4,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                    className="flex justify-center mb-4"
                                                >
                                                    <div
                                                        className="
                                                    w-14 h-14 rounded-full
                                                    bg-gradient-to-br from-beige-richest/25 to-primary/15
                                                    border border-beige-richest/30
                                                    flex items-center justify-center
                                                    shadow-[0_0_24px_rgba(206,162,119,0.25)]
                                                "
                                                    >
                                                        <CheckCircle2
                                                            size={26}
                                                            className="text-beige-richest"
                                                            strokeWidth={1.5}
                                                        />
                                                    </div>
                                                </motion.div>

                                                <p className="text-center font-display font-semibold text-foreground text-base mb-1 tracking-tight">
                                                    Termin wybrany
                                                </p>
                                                <p className="text-center text-xs text-muted-foreground/70 tracking-wide mb-5">
                                                    Potwierdź, aby sfinalizować rezerwację
                                                </p>

                                                {/* Summary card */}
                                                <div className="rounded-xl border border-beige-medium/30 bg-white/25 p-4 space-y-2.5 mb-5">
                                                    <SummaryRow
                                                        icon={<CalendarDays size={12} />}
                                                        label={formatLongDate(selectedDate)}
                                                    />
                                                    <div className="h-px bg-border/30" />
                                                    <SummaryRow
                                                        icon={<Clock size={12} />}
                                                        label={selectedTime}
                                                    />
                                                </div>

                                                {/* Actions */}
                                                <div className="grid grid-cols-2 gap-2.5">
                                                    <button
                                                        onClick={handleReset}
                                                        className="
                                                        py-2.5 rounded-xl text-xs font-medium tracking-wide
                                                        border border-border/50 text-muted-foreground
                                                        fine-pointer:hover:border-border fine-pointer:hover:text-foreground
                                                        transition-all duration-motion-micro ease-motion-standard motion-reduce:transition-none active:scale-[0.97]
                                                    "
                                                    >
                                                        Zmień termin
                                                    </button>
                                                    <button
                                                        className="
                                                        relative py-2.5 rounded-xl text-xs font-semibold tracking-wide overflow-hidden
                                                        bg-primary text-primary-foreground
                                                        shadow-[0_4px_16px_rgba(45,32,44,0.3)]
                                                        fine-pointer:hover:shadow-[0_6px_22px_rgba(45,32,44,0.4)]
                                                        fine-pointer:hover:scale-[1.02] active:scale-[0.98]
                                                        transition-all duration-motion-micro ease-motion-standard motion-reduce:transition-none
                                                    "
                                                    >
                                                        <span className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                                                        <span className="relative z-10">
                                                            Potwierdź
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Bottom glow strip */}
                                            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                                        </motion.div>
                                    )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Outer gradient border overlay */}
                <div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.1) 40%, rgba(206,162,119,0.08) 100%)',
                        mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                        maskComposite: 'exclude',
                        WebkitMask:
                            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                        WebkitMaskComposite: 'destination-out',
                        padding: '1px',
                    }}
                />
            </div>
        </div>
    );
}

// ─── Tiny helpers ────────────────────────────────────────

function LegendItem({ dot, label }: { dot: string; label: string }) {
    return (
        <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${dot}`} />
            <span className="text-[10px] text-muted-foreground/60 tracking-wide">{label}</span>
        </div>
    );
}

function SummaryRow({ icon, label }: { icon: React.ReactNode; label: string }) {
    return (
        <div className="flex items-center gap-2.5">
            <span className="text-beige-richest/70 flex-shrink-0">{icon}</span>
            <span className="text-sm text-foreground font-medium capitalize leading-snug">
                {label}
            </span>
        </div>
    );
}
