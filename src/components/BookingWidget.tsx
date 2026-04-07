'use client';
import { logger } from '@/lib/client-logger';

import { useState, useEffect, lazy, Suspense } from 'react';
import { adminApi, type Service, type TimeSlot } from '../services/adminApi';
import { Check } from 'lucide-react';
import { SkeletonBox } from '@/components/SkeletonLoader';
import { markComponentReveal, markComponentSkeleton } from '@/lib/performance/perceivedTimingMarks';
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
const ConfirmationStep = lazy(() => import('./booking/ConfirmationStep'));

const STEP_LABELS: Record<BookingStep, string> = {
    service: 'Usługa',
    datetime: 'Termin',
    details: 'Dane',
    confirmation: 'Gotowe',
};

const StepSkeleton = () => (
    <div className="py-8" aria-live="polite" aria-label="Loading booking step" aria-busy="true">
        <div className="space-y-4">
            <SkeletonBox className="h-5 w-40 rounded-full" />
            <SkeletonBox className="h-12 w-full rounded-2xl" />
            <SkeletonBox className="h-12 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-3 pt-2">
                <SkeletonBox className="h-10 w-full rounded-xl" />
                <SkeletonBox className="h-10 w-full rounded-xl" />
            </div>
        </div>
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
    const [error, setError] = useState<string>('');

    useEffect(() => {
        loadServices();
    }, []);

    useEffect(() => {
        if (bookingData.service_id && bookingData.booking_date) {
            loadAvailableSlots();
        }
    }, [bookingData.service_id, bookingData.booking_date]);

    useEffect(() => {
        if (loading && step === 'service') {
            markComponentSkeleton('booking-widget');
            return;
        }

        markComponentReveal('booking-widget');
    }, [loading, step]);

    const loadServices = async () => {
        setError('');
        setLoading(true);
        try {
            const response = await adminApi.getServices();
            setServices(response.data || []);
        } catch (err) {
            logger.error('Failed to load services:', { error: err });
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
            logger.error('Failed to load slots:', { error: err });
            setError('Nie udało się załadować dostępnych terminów.');
        }
    };

    if (loading && step === 'service') {
        return (
            <div className="py-10" aria-busy="true">
                <StepSkeleton />
            </div>
        );
    }

    if (error && step === 'service' && services.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 gap-5">
                <p className="text-[hsl(var(--error,0_84%_60%))] text-sm tracking-wide">{error}</p>
                <button
                    onClick={loadServices}
                    className="px-6 py-2.5 bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] rounded-full text-sm font-medium tracking-wide hover:opacity-90 transition-opacity"
                >
                    Spróbuj ponownie
                </button>
            </div>
        );
    }

    const currentStepIndex = STEP_ORDER.indexOf(step);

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
        <div className="max-w-2xl mx-auto relative group">
            {/* Ambient Background Glow Effect */}
            <div className="absolute -inset-4 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.15)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none rounded-[3rem]" />

            {/* Outer glassmorphic shell */}
            <div className="surface-glass rounded-3xl overflow-hidden border border-[hsl(var(--border)/0.5)] shadow-[0_8px_32px_-4px_rgba(0,0,0,0.1)] backdrop-blur-2xl relative z-10 transition-all duration-500">
                {/* Top accent line — thin geometric highlight */}
                <div
                    className="h-[2px] w-full"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, hsl(var(--warm) / 0.6) 30%, hsl(var(--warm) / 0.9) 50%, hsl(var(--warm) / 0.6) 70%, transparent 100%)',
                        boxShadow: '0 1px 10px 0 hsl(var(--warm) / 0.35)',
                    }}
                />

                {/* Progress Stepper — geometric rail */}
                <div className="px-6 sm:px-8 pt-8 pb-6 bg-gradient-to-b from-[hsl(var(--primary)/0.02)] to-transparent">
                    <div className="flex items-center justify-between">
                        {STEP_ORDER.map((s, i) => {
                            const isCompleted = currentStepIndex > i;
                            const isCurrent = step === s;

                            return (
                                <div key={s} className="flex items-center flex-1 last:flex-none">
                                    {/* Step indicator */}
                                    <div className="flex flex-col items-center gap-2">
                                        <div
                                            className={`
                                                w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium
                                                transition-all duration-500 ease-out relative z-10
                                                ${
                                                    isCurrent
                                                        ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-[0_0_20px_hsl(var(--primary)/0.4)] scale-110'
                                                        : isCompleted
                                                          ? 'bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.4)] shadow-[inset_0_0_10px_hsl(var(--primary)/0.1)]'
                                                          : 'bg-[hsl(var(--secondary)/0.3)] text-[hsl(var(--muted-foreground)/0.7)] border border-[hsl(var(--border))] backdrop-blur-md'
                                                }
                                            `}
                                        >
                                            {isCompleted ? (
                                                <Check size={14} strokeWidth={2.5} />
                                            ) : (
                                                <span>{i + 1}</span>
                                            )}
                                        </div>
                                        <span
                                            className={`
                                                text-[10px] uppercase tracking-[0.15em] font-medium hidden sm:block
                                                transition-all duration-500
                                                ${
                                                    isCurrent
                                                        ? 'text-[hsl(var(--foreground))] drop-shadow-[0_0_8px_hsl(var(--primary)/0.3)]'
                                                        : isCompleted
                                                          ? 'text-[hsl(var(--muted-foreground))]'
                                                          : 'text-[hsl(var(--muted-foreground)/0.5)]'
                                                }
                                            `}
                                        >
                                            {STEP_LABELS[s]}
                                        </span>
                                    </div>

                                    {/* Connecting hairline */}
                                    {i < STEP_ORDER.length - 1 && (
                                        <div className="flex-1 mx-2 sm:mx-3 mt-[-1.25rem] sm:mt-[-1.25rem] relative">
                                            <div
                                                className={`
                                                    h-[2px] w-full transition-all duration-500 rounded-full
                                                    ${
                                                        isCompleted
                                                            ? 'bg-[hsl(var(--primary)/0.5)] shadow-[0_0_8px_hsl(var(--primary)/0.3)]'
                                                            : 'bg-[hsl(var(--border)/0.5)]'
                                                    }
                                                `}
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Separator */}
                <div className="h-px bg-[hsl(var(--border)/0.5)] mx-6 sm:mx-8" />

                {/* Content area */}
                <div className="p-6 sm:p-8">
                    {error && (
                        <div className="mb-6 px-5 py-4 rounded-xl border border-red-200/60 bg-red-50/40 text-red-600 text-sm tracking-wide">
                            {error}
                        </div>
                    )}

                    <Suspense fallback={<StepSkeleton />}>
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
                                setBookingReference={setBookingReference}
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
        </div>
    );
}
