'use client';

import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { getDaysInMonth, isDateDisabled, formatDate, type DateTimeStepProps } from './types';

export default function DateTimeStep({
    bookingData, setBookingData, setStep,
    selectedDate, setSelectedDate,
    currentMonth, setCurrentMonth,
    availableSlots,
}: DateTimeStepProps) {
    const handleDateSelect = (date: Date) => {
        setSelectedDate(date);
        setBookingData({
            ...bookingData,
            booking_date: date.toISOString().split('T')[0],
            booking_time: '',
        });
    };

    const handleTimeSelect = (time: string) => {
        setBookingData({ ...bookingData, booking_time: time });
        setStep('details');
    };

    return (
        <div>
            <button
                onClick={() => setStep('service')}
                className="flex items-center gap-1 text-primary mb-4 hover:underline"
            >
                <ChevronLeft size={16} /> Wróć
            </button>
            <h2 className="text-xl font-bold text-gray-900 mb-4 font-display">
                Wybierz termin
            </h2>

            {/* Calendar - 4 Layer Panel Style */}
            <div className="relative group mb-6">
                {/* Layer 1: Glow effect */}
                <div className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: 'var(--glow-opacity, 0.35)' }} />

                {/* Layer 2: Gradient border */}
                <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                {/* Layer 3: Main panel */}
                <div className="relative overflow-hidden rounded-[1.25rem] surface-elevated shadow-xl group-hover:shadow-2xl transition-all duration-300">
                    <div className="relative z-10 flex flex-col p-3 md:p-4">
                        {/* Layer 4: Interior Glass Panel */}
                        <div className="w-full rounded-[1rem] surface-glass p-4 sm:p-5 shadow-xl group-hover:shadow-2xl transition-all duration-300 overflow-hidden">
                            <div className="flex items-center justify-between mb-4">
                                <button
                                    onClick={() =>
                                        setCurrentMonth(
                                            new Date(
                                                currentMonth.getFullYear(),
                                                currentMonth.getMonth() - 1
                                            )
                                        )
                                    }
                                    className="p-2 hover:bg-secondary rounded-lg text-primary transition-colors"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="font-medium font-display text-lg">
                                    {currentMonth.toLocaleDateString('pl-PL', {
                                        month: 'long',
                                        year: 'numeric',
                                    })}
                                </span>
                                <button
                                    onClick={() =>
                                        setCurrentMonth(
                                            new Date(
                                                currentMonth.getFullYear(),
                                                currentMonth.getMonth() + 1
                                            )
                                        )
                                    }
                                    className="p-2 hover:bg-secondary rounded-lg text-primary transition-colors"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>

                            <div className="grid grid-cols-7 gap-1 text-center text-sm">
                                {['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'].map(
                                    (day) => (
                                        <div
                                            key={day}
                                            className="py-2 text-muted-foreground font-medium"
                                        >
                                            {day}
                                        </div>
                                    )
                                )}
                                {getDaysInMonth(currentMonth).map((date, i) => (
                                    <button
                                        key={i}
                                        onClick={() =>
                                            date &&
                                            !isDateDisabled(date) &&
                                            handleDateSelect(date)
                                        }
                                        disabled={!date || isDateDisabled(date)}
                                        className={`py-2 rounded-lg transition-colors ${
                                            !date
                                                ? ''
                                                : isDateDisabled(date)
                                                  ? 'text-gray-300 cursor-not-allowed'
                                                  : selectedDate.toDateString() ===
                                                      date.toDateString()
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'hover:bg-primary/10 text-gray-700'
                                        }`}
                                    >
                                        {date?.getDate()}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Time Slots */}
            {bookingData.booking_date && (
                <div>
                    <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                        <Calendar className="inline mr-2 text-primary" size={16} />
                        {formatDate(selectedDate)}
                    </h3>
                    <div className="grid grid-cols-4 gap-2">
                        {availableSlots.map((slot) => (
                            <button
                                key={slot.time}
                                onClick={() => handleTimeSelect(slot.time)}
                                className={`py-2 px-3 rounded-lg border text-sm transition-colors ${
                                    bookingData.booking_time === slot.time
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'border-border hover:border-primary/50 hover:bg-secondary/50'
                                }`}
                            >
                                {slot.time}
                            </button>
                        ))}
                    </div>
                    {availableSlots.length === 0 && (
                        <p className="text-center text-gray-500 py-4">
                            Brak dostępnych terminów w tym dniu
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
