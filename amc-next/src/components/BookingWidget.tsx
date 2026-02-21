'use client';

import { useState, useEffect, lazy, Suspense } from 'react';
import { adminApi, type Service, type TimeSlot } from '@/services/adminApi';
import {
    STEP_ORDER,
    INITIAL_BOOKING_DATA,
    type BookingStep,
    type BookingData,
} from './booking/types';

// Lazy load step components — each step is a separate chunk
const ServiceStep = lazy(() => import('./booking/ServiceStep'));
const DateTimeStep = lazy(() => import('./booking/DateTimeStep'));
const DetailsStep = lazy(() => import('./booking/DetailsStep'));
const PaymentStep = lazy(() => import('./booking/PaymentStep'));
const ConfirmationStep = lazy(() => import('./booking/ConfirmationStep'));

const StepSpinner = () => (
    <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
);

export default function BookingWidget() {
    const [step, setStep] = useState<BookingStep>('service');
    const [services, setServices] = useState<Service[]>([]);
    const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
    const [bookingData, setBookingData] = useState<BookingData>(INITIAL_BOOKING_DATA);
    const [bookingReference, setBookingReference] = useState<string>('');
    const [clientSecret, setClientSecret] = useState<string>('');
    const [error, setError] = useState<string>('');

    useEffect(() => {
        loadServices();
    }, []);

    useEffect(() => {
        if (bookingData.service_id && bookingData.booking_date) {
            loadAvailableSlots();
        }
    }, [bookingData.service_id, bookingData.booking_date]);

    const loadServices = async () => {
        setError('');
        setLoading(true);
        try {
            const response = await adminApi.getServices();
            setServices(response.data || []);
        } catch (err) {
            console.error('Failed to load services:', err);
            setError('Nie udało się załadować usług. Spróbuj ponownie.');
        } finally {
            setLoading(false);
        }
    };

    const loadAvailableSlots = async () => {
        try {
            const response = await adminApi.getAvailableSlots(
                bookingData.booking_date,
                bookingData.service_id || undefined
            );
            setAvailableSlots(response.data || []);
        } catch (err) {
            console.error('Failed to load slots:', err);
            setError('Nie udało się załadować dostępnych terminów.');
        }
    };

    if (loading && step === 'service') {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error && step === 'service' && services.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
                <p className="text-red-600 text-sm">{error}</p>
                <button
                    onClick={loadServices}
                    className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition-colors"
                >
                    Spróbuj ponownie
                </button>
            </div>
        );
    }

    // Shared props for all steps
    const sharedProps = {
        bookingData,
        setBookingData,
        setStep,
        loading,
        setLoading,
        error,
        setError,
    };

    return (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-border">
            {/* Progress Steps */}
            <div className="bg-secondary/30 px-6 py-4 border-b border-border">
                <div className="flex items-center justify-between">
                    {STEP_ORDER.map((s, i) => (
                        <div key={s} className="flex items-center">
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                                    step === s
                                        ? 'bg-primary text-primary-foreground'
                                        : STEP_ORDER.indexOf(step) > i
                                          ? 'bg-primary/20 text-primary'
                                          : 'bg-muted text-muted-foreground'
                                }`}
                            >
                                {i + 1}
                            </div>
                            {i < 4 && <div className="w-8 h-0.5 bg-border mx-1" />}
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-6">
                {error && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                        {error}
                    </div>
                )}

                <Suspense fallback={<StepSpinner />}>
                    {step === 'service' && <ServiceStep {...sharedProps} services={services} />}

                    {step === 'datetime' && (
                        <DateTimeStep
                            {...sharedProps}
                            selectedDate={selectedDate}
                            setSelectedDate={setSelectedDate}
                            currentMonth={currentMonth}
                            setCurrentMonth={setCurrentMonth}
                            availableSlots={availableSlots}
                        />
                    )}

                    {step === 'details' && (
                        <DetailsStep
                            {...sharedProps}
                            selectedDate={selectedDate}
                            setClientSecret={setClientSecret}
                            setBookingReference={setBookingReference}
                        />
                    )}

                    {step === 'payment' && clientSecret && (
                        <PaymentStep
                            {...sharedProps}
                            clientSecret={clientSecret}
                            selectedDate={selectedDate}
                        />
                    )}

                    {step === 'confirmation' && (
                        <ConfirmationStep
                            bookingData={bookingData}
                            bookingReference={bookingReference}
                            selectedDate={selectedDate}
                        />
                    )}
                </Suspense>
            </div>
        </div>
    );
}
