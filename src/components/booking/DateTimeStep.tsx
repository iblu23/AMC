import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (
        <div>
            <button
                onClick={() => setStep('service')}
                className="flex items-center gap-1 text-[hsl(var(--primary))] text-sm mb-5 hover:opacity-80 transition-opacity tracking-wide"
            >
                <ChevronLeft size={15} /> Wróć
            </button>

            <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                Wybierz termin
            </h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                Wybierz dzień i godzinę wizyty
            </p>

            {/* Calendar panel */}
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/var(--card-opacity,0.5))] p-5 sm:p-6 mb-6">

                {/* Month navigation */}
                <div className="flex items-center justify-between mb-5">
                    <button
                        onClick={() =>
                            setCurrentMonth(
                                new Date(
                                    currentMonth.getFullYear(),
                                    currentMonth.getMonth() - 1
                                )
                            )
                        }
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))] transition-all duration-200"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    <span className="font-display font-medium text-[hsl(var(--foreground))] tracking-tight capitalize">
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
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))] transition-all duration-200"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>

                {/* Day-of-week headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'].map(
                        (day) => (
                            <div
                                key={day}
                                className="text-center text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] py-2"
                            >
                                {day}
                            </div>
                        )
                    )}
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-1 relative z-10">
                    {/* Ambient calendar glow */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.03)_0%,transparent_70%)] pointer-events-none" />

                    {getDaysInMonth(currentMonth).map((date, i) => {
                        const isDisabled = !date || isDateDisabled(date);
                        const isSelected = date && selectedDate.toDateString() === date.toDateString();

                        return (
                            <button
                                key={i}
                                disabled={isDisabled}
                                onClick={() => date && handleDateSelect(date)}
                                className={`
                                    relative h-10 w-full rounded-xl flex items-center justify-center text-sm transition-all duration-300
                                    ${!date ? 'invisible' : ''}
                                    ${isDisabled
                                        ? 'text-[hsl(var(--muted-foreground))] opacity-20 cursor-not-allowed'
                                        : isSelected
                                          ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_4px_15px_hsl(var(--primary)/0.4)] font-medium scale-105 z-10'
                                          : 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary)/0.5)] hover:text-[hsl(var(--primary))] hover:shadow-[0_2px_8px_hsl(var(--primary)/0.1)]'
                                    }
                                `}
                            >
                                {date?.getDate()}
                                {isSelected && (
                                    <div className="absolute inset-0 rounded-xl border border-[hsl(var(--primary-foreground)/0.3)] shadow-[inset_0_0_8px_hsl(var(--primary-foreground)/0.2)] pointer-events-none" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Time Slots */}
            {bookingData.booking_date && (
                <div>
                    <h3 className="font-medium text-[hsl(var(--foreground))] mb-4 flex items-center gap-2 tracking-tight">
                        <Clock className="text-[hsl(var(--primary))]" size={15} />
                        <span className="capitalize">{formatDate(selectedDate)}</span>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {availableSlots.map((slot) => {
                            const isActive = bookingData.booking_time === slot.time;
                            return (
                                <button
                                    key={slot.time}
                                    onClick={() => handleTimeSelect(slot.time)}
                                    className={`
                                        relative py-2.5 px-3 rounded-xl text-sm font-medium tabular-nums
                                        transition-all duration-300 overflow-hidden group
                                        ${isActive
                                            ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_4px_15px_hsl(var(--primary)/0.4)] scale-105 z-10'
                                            : 'border border-[hsl(var(--border)/0.5)] text-[hsl(var(--foreground))] hover:border-[hsl(var(--primary)/0.4)] hover:shadow-[0_4px_12px_hsl(var(--primary)/0.08)] bg-[hsl(var(--card)/0.3)] backdrop-blur-sm'
                                        }
                                    `}
                                >
                                    {/* Inner ambient glow on hover for inactive slots */}
                                    {!isActive && (
                                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.05)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                    )}
                                    <span className="relative z-10">{slot.time}</span>
                                    
                                    {isActive && (
                                        <div className="absolute inset-0 rounded-xl border border-[hsl(var(--primary-foreground)/0.3)] shadow-[inset_0_0_8px_hsl(var(--primary-foreground)/0.2)] pointer-events-none" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    {availableSlots.length === 0 && (
                        <p className="text-center text-[hsl(var(--muted-foreground))] py-8 text-sm tracking-wide">
                            Brak dostępnych terminów w tym dniu
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
