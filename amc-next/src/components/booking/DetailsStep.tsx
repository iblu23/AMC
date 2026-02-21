'use client';

import { useState } from 'react';
import { ChevronLeft, User, Mail, Phone, CreditCard } from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import { formatDate, type DetailsStepProps } from './types';

interface DetailsStepFullProps extends DetailsStepProps {
    setClientSecret: React.Dispatch<React.SetStateAction<string>>;
    setBookingReference: React.Dispatch<React.SetStateAction<string>>;
}

export default function DetailsStep({
    bookingData, setBookingData, setStep,
    loading, setLoading, setError,
    selectedDate,
    setClientSecret, setBookingReference,
}: DetailsStepFullProps) {
    const [submitting, setSubmitting] = useState(false);

    const handleDetailsSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        setSubmitting(true);

        try {
            const response = await adminApi.createBooking({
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

                if (bookingData.service_price <= 0) {
                    setStep('confirmation');
                    return;
                }

                const paymentResponse = await adminApi.createPaymentIntent(response.data.id);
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

    return (
        <div>
            <button
                onClick={() => setStep('datetime')}
                className="flex items-center gap-1 text-primary mb-4 hover:underline"
            >
                <ChevronLeft size={16} /> Wróć
            </button>
            <h2 className="text-xl font-bold text-gray-900 mb-4 font-display">
                Twoje dane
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

            <form onSubmit={handleDetailsSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <User className="inline mr-1 text-primary" size={14} /> Imię i
                        nazwisko *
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
                        className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <Mail className="inline mr-1 text-primary" size={14} /> Email *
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
                        className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        <Phone className="inline mr-1 text-primary" size={14} /> Telefon
                        *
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
                        className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Uwagi (opcjonalnie)
                    </label>
                    <textarea
                        value={bookingData.notes}
                        onChange={(e) =>
                            setBookingData({ ...bookingData, notes: e.target.value })
                        }
                        rows={3}
                        className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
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
                    className="w-full py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                >
                    {submitting ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <>
                            <CreditCard size={18} /> Przejdź do płatności
                        </>
                    )}
                </button>
                {(!bookingData.customer_name ||
                    !bookingData.customer_email ||
                    !bookingData.customer_phone) && (
                    <p className="text-sm text-gray-500 text-center">
                        Wypełnij wszystkie wymagane pola aby kontynuować
                    </p>
                )}
            </form>
        </div>
    );
}
