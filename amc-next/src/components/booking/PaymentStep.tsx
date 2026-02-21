'use client';

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { adminApi } from '@/services/adminApi';
import { formatDate, type PaymentStepProps } from './types';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY || 'pk_test_placeholder');

function PaymentForm({ amount, onSuccess }: { amount: number; onSuccess: () => void }) {
    const stripe = useStripe();
    const elements = useElements();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>('');

    const handleSubmit = async (e: React.FormEvent) => {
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
                await adminApi.confirmPayment(paymentIntent.id);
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
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                    {error}
                </div>
            )}

            <PaymentElement className="mb-4" />

            <button
                type="submit"
                disabled={!stripe || loading}
                className="w-full py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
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
    bookingData, setStep, selectedDate, clientSecret,
}: PaymentStepProps) {
    const handlePaymentSuccess = () => {
        setStep('confirmation');
    };

    return (
        <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4 font-display">
                Płatność
            </h2>

            <div className="bg-secondary/30 border border-border rounded-lg p-4 mb-6">
                <p className="font-medium text-gray-900">{bookingData.service_name}</p>
                <p className="text-sm text-gray-600">
                    {formatDate(selectedDate)} o {bookingData.booking_time}
                </p>
                <p className="text-primary font-bold mt-1">
                    {bookingData.service_price.toFixed(2)} PLN
                </p>
            </div>

            <Elements stripe={stripePromise} options={{ clientSecret }}>
                <PaymentForm
                    amount={bookingData.service_price}
                    onSuccess={handlePaymentSuccess}
                />
            </Elements>
        </div>
    );
}
