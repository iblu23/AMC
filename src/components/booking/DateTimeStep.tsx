import { ChevronLeft } from 'lucide-react';
import BookingCalendar from './BookingCalendar';
import { type DateTimeStepProps } from './types';

export default function DateTimeStep({
    bookingData,
    setBookingData,
    setStep,
    selectedDate,
    setSelectedDate,
    currentMonth,
    setCurrentMonth,
    availableSlots,
}: DateTimeStepProps) {
    const handleDateSelect = (date: Date) => {
        setSelectedDate(date);
        setCurrentMonth(new Date(date.getFullYear(), date.getMonth(), 1));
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

            <BookingCalendar
                className="mt-2"
                showHeader={false}
                showConfirmationState={false}
                allowDateSelectionWithoutAvailability
                selectedDate={selectedDate}
                currentMonth={currentMonth}
                onDateChange={handleDateSelect}
                onMonthChange={setCurrentMonth}
                timeSlots={availableSlots.map((slot) => slot.time)}
                onTimeSelect={handleTimeSelect}
            />
        </div>
    );
}
