import { Check } from 'lucide-react';
import { formatDate, type ConfirmationStepProps } from './types';

export default function ConfirmationStep({
    bookingData,
    bookingReference,
    selectedDate,
}: ConfirmationStepProps) {
    return (
        <div className="text-center py-10">
            {/* Geometric checkmark ring */}
            <div className="w-16 h-16 rounded-full border-2 border-[hsl(var(--primary))] flex items-center justify-center mx-auto mb-5">
                <Check className="text-[hsl(var(--primary))]" size={28} strokeWidth={2.5} />
            </div>

            <h2 className="text-2xl font-semibold text-[hsl(var(--foreground))] mb-2 font-display tracking-tight">
                Rezerwacja potwierdzona!
            </h2>
            <p className="text-[hsl(var(--muted-foreground))] mb-7 tracking-wide text-sm">
                Dziękujemy za rezerwację
            </p>

            {/* Reference card */}
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/var(--card-opacity,0.5))] glass-engine p-6 text-left max-w-sm mx-auto">
                <p className="text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))] font-medium">
                    Numer rezerwacji
                </p>
                <p className="font-mono text-lg font-bold text-[hsl(var(--primary))] mt-1 tabular-nums">
                    {bookingReference}
                </p>
                <div className="h-px bg-[hsl(var(--border)/0.5)] my-4" />
                <p className="font-medium text-[hsl(var(--foreground))] tracking-tight">
                    {bookingData.service_name}
                </p>
                <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1 capitalize">
                    {formatDate(selectedDate)} o {bookingData.booking_time}
                </p>
            </div>

            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-8 tracking-wide">
                Potwierdzenie zostało wysłane na {bookingData.customer_email}
            </p>
        </div>
    );
}
