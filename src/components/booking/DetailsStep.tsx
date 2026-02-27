import { useState } from 'react';
import { ChevronLeft, User, Mail, Phone, CreditCard } from 'lucide-react';
import { createBooking } from '@/domains/booking/services/client';
import { createPaymentIntent } from '@/domains/payments/services/client';
import { trackVisitEvent } from '@/lib/visitTracking';
import { formatDate, type DetailsStepProps } from './types';

interface DetailsStepFullProps extends DetailsStepProps {
    setClientSecret: React.Dispatch<React.SetStateAction<string>>;
    setBookingReference: React.Dispatch<React.SetStateAction<string>>;
}

export default function DetailsStep({
    bookingData,
    setBookingData,
    setStep,
    loading,
    setLoading,
    setError,
    selectedDate,
    setClientSecret,
    setBookingReference,
}: DetailsStepFullProps) {
    const [submitting, setSubmitting] = useState(false);

    const handleDetailsSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        setSubmitting(true);

        try {
            const response = await createBooking({
                service_id: bookingData.service_id!,
                customer_name: bookingData.customer_name,
                customer_email: bookingData.customer_email,
                customer_phone: bookingData.customer_phone,
                booking_date: bookingData.booking_date,
                booking_time: bookingData.booking_time,
                notes: bookingData.notes,
            });

            if (response.success && response.data) {
                setBookingReference(response.data.booking_reference);
                trackVisitEvent({ eventType: 'booking_create_success', isConversion: true });

                if (bookingData.service_price <= 0) {
                    setStep('confirmation');
                    return;
                }

                const paymentResponse = await createPaymentIntent(response.data.id);
                if (paymentResponse.data?.clientSecret) {
                    setClientSecret(paymentResponse.data.clientSecret);
                    setStep('payment');
                }
            } else {
                throw new Error(response.error || 'Nie udało się utworzyć rezerwacji');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Nie udało się utworzyć rezerwacji');
        } finally {
            setLoading(false);
            setSubmitting(false);
        }
    };

    const inputBaseClass =
        'w-full px-4 py-3 bg-[hsl(var(--secondary)/0.15)] backdrop-blur-md border border-[hsl(var(--border)/0.5)] focus:border-transparent focus:bg-[hsl(var(--secondary)/0.25)] focus:shadow-[0_0_20px_hsl(var(--primary)/0.15),inset_0_0_10px_hsl(var(--primary)/0.05)] rounded-xl outline-none transition-all duration-400 text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground)/0.5)]';

    return (
        <div className="relative group">
            {/* Ambient background glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.08)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none" />

            <button
                onClick={() => setStep('datetime')}
                className="flex items-center gap-1 text-[hsl(var(--primary))] text-sm mb-5 hover:opacity-80 transition-opacity tracking-wide relative z-10"
            >
                <ChevronLeft size={15} /> Wróć
            </button>

            <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight relative z-10">
                Twoje dane
            </h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide relative z-10">
                Uzupełnij informacje potrzebne do rezerwacji
            </p>

            {/* Booking summary card - Enhanced with inner gradient and reflective top edge */}
            <div className="relative rounded-2xl border border-[hsl(var(--border)/0.5)] bg-[hsl(var(--card)/var(--card-opacity,0.5))] backdrop-blur-md p-5 mb-7 overflow-hidden z-10">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary)/0.3)] to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--primary)/0.03)] to-transparent pointer-events-none" />

                <div className="relative z-10">
                    <p className="font-medium text-[hsl(var(--foreground))] tracking-tight">
                        {bookingData.service_name}
                    </p>
                    <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1 capitalize">
                        {formatDate(selectedDate)} o {bookingData.booking_time}
                    </p>
                    <p className="text-[hsl(var(--primary))] font-semibold mt-2 tabular-nums">
                        {bookingData.service_price.toFixed(2)} PLN
                    </p>
                </div>
            </div>

            <form onSubmit={handleDetailsSubmit} className="space-y-5 relative z-10">
                <div className="group/input relative">
                    <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-2 ml-1">
                        <User size={12} className="text-[hsl(var(--primary))]" /> Imię i nazwisko *
                    </label>
                    <input
                        type="text"
                        value={bookingData.customer_name}
                        onChange={(e) =>
                            setBookingData({
                                ...bookingData,
                                customer_name: e.target.value,
                            })
                        }
                        required
                        className={inputBaseClass}
                    />
                </div>

                <div className="group/input relative">
                    <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-2 ml-1">
                        <Mail size={12} className="text-[hsl(var(--primary))]" /> Email *
                    </label>
                    <input
                        type="email"
                        value={bookingData.customer_email}
                        onChange={(e) =>
                            setBookingData({
                                ...bookingData,
                                customer_email: e.target.value,
                            })
                        }
                        required
                        className={inputBaseClass}
                    />
                </div>

                <div className="group/input relative">
                    <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-2 ml-1">
                        <Phone size={12} className="text-[hsl(var(--primary))]" /> Telefon *
                    </label>
                    <input
                        type="tel"
                        value={bookingData.customer_phone}
                        onChange={(e) =>
                            setBookingData({
                                ...bookingData,
                                customer_phone: e.target.value,
                            })
                        }
                        required
                        className={inputBaseClass}
                    />
                </div>

                <div className="group/input relative">
                    <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.15em] font-medium text-[hsl(var(--muted-foreground))] mb-2 ml-1">
                        Uwagi (opcjonalnie)
                    </label>
                    <textarea
                        value={bookingData.notes}
                        onChange={(e) => setBookingData({ ...bookingData, notes: e.target.value })}
                        rows={3}
                        className={inputBaseClass + ' resize-none'}
                    />
                </div>

                <button
                    type="submit"
                    disabled={
                        loading ||
                        submitting ||
                        !bookingData.customer_name ||
                        !bookingData.customer_email ||
                        !bookingData.customer_phone
                    }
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
                    {submitting ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <>
                            <CreditCard size={17} /> Przejdź do płatności
                        </>
                    )}
                </button>
                {(!bookingData.customer_name ||
                    !bookingData.customer_email ||
                    !bookingData.customer_phone) && (
                    <p className="text-[10px] text-[hsl(var(--muted-foreground))] text-center uppercase tracking-[0.15em]">
                        Wypełnij wszystkie wymagane pola aby kontynuować
                    </p>
                )}
            </form>
        </div>
    );
}
