'use client';

import { useState, type FormEvent } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { confirmPayment } from '@/domains/payments/services/client';
import { trackVisitEvent } from '@/lib/visitTracking';
import { formatDate, type PaymentStepProps } from './types';

const stripePublicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY;
const isStripeConfigured = Boolean(stripePublicKey && stripePublicKey.startsWith('pk_'));
const stripePromise = isStripeConfigured ? loadStripe(stripePublicKey as string) : null;

function PaymentForm({ amount, onSuccess }: { amount: number; onSuccess: () => void }) {
    const stripe = useStripe();
    const elements = useElements();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!stripe || !elements) return;

        setLoading(true);
        setError('');

        try {
            const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
                elements,
                redirect: 'if_required',
            });

            if (stripeError) {
                setError(stripeError.message || 'Płatność nie powiodła się');
            } else if (paymentIntent?.status === 'succeeded') {
                await confirmPayment(paymentIntent.id);
                trackVisitEvent({ eventType: 'payment_success', isConversion: true });
                onSuccess();
            }
        } catch {
            setError('Wystąpił błąd podczas przetwarzania płatności');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {error && (
                <div className="mb-5 px-5 py-4 rounded-xl border border-red-200/60 bg-red-50/40 text-red-600 text-sm tracking-wide">
                    {error}
                </div>
            )}

            <PaymentElement className="mb-6" />

            <button
                type="submit"
                disabled={!stripe || loading}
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
                {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                    <>Zapłać {amount.toFixed(2)} PLN</>
                )}
            </button>
        </form>
    );
}

export default function PaymentStep({
    bookingData,
    setStep,
    selectedDate,
    clientSecret,
}: PaymentStepProps) {
    const handlePaymentSuccess = () => {
        setStep('confirmation');
    };

    return (
        <div>
            <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                Płatność
            </h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                Dokończ rezerwację bezpieczną płatnością online
            </p>

            {/* Booking summary card */}
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/var(--card-opacity,0.5))] p-5 mb-7">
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

            {!isStripeConfigured || !stripePromise ? (
                <div className="rounded-xl border border-red-200/60 bg-red-50/40 px-5 py-4 text-sm text-red-700">
                    Płatności online są chwilowo niedostępne. Skontaktuj się z recepcją, aby
                    dokończyć rezerwację.
                </div>
            ) : (
                <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <PaymentForm
                        amount={bookingData.service_price}
                        onSuccess={handlePaymentSuccess}
                    />
                </Elements>
            )}
        </div>
    );
}
