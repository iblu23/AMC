import { useState, useEffect } from 'react';
import { adminApi, type Service, type TimeSlot } from '../services/adminApi';
import {
    Calendar,
    User,
    Mail,
    Phone,
    ChevronLeft,
    ChevronRight,
    Check,
    CreditCard,
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || 'pk_test_placeholder');

type BookingStep = 'service' | 'datetime' | 'details' | 'payment' | 'confirmation';

interface BookingData {
    service_id: number | null;
    service_name: string;
    service_price: number;
    booking_date: string;
    booking_time: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    notes: string;
}

export default function BookingWidget() {
    const [step, setStep] = useState<BookingStep>('service');
    const [services, setServices] = useState<Service[]>([]);
    const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
    const [bookingData, setBookingData] = useState<BookingData>({
        service_id: null,
        service_name: '',
        service_price: 0,
        booking_date: '',
        booking_time: '',
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        notes: '',
    });
    // const [bookingId, setBookingId] = useState<number | null>(null); // Unused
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
        try {
            const response = await adminApi.getServices();
            setServices(response.data || []);
        } catch (error) {
            console.error('Failed to load services:', error);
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
        } catch (error) {
            console.error('Failed to load slots:', error);
        }
    };

    const handleServiceSelect = (service: Service) => {
        setBookingData({
            ...bookingData,
            service_id: service.id,
            service_name: service.name,
            service_price: service.price,
        });
        setStep('datetime');
    };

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

    const handleDetailsSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            // Create booking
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
                // setBookingId(response.data.id); // Unused
                setBookingReference(response.data.booking_reference);

                // If service is free, skip payment step
                if (bookingData.service_price <= 0) {
                    setStep('confirmation');
                    return;
                }

                // Create payment intent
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
        }
    };

    const handlePaymentSuccess = () => {
        setStep('confirmation');
    };

    // Calendar helpers
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const days: (Date | null)[] = [];

        // Add empty days for padding
        for (let i = 0; i < firstDay.getDay(); i++) {
            days.push(null);
        }

        // Add actual days
        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push(new Date(year, month, i));
        }

        return days;
    };

    const isDateDisabled = (date: Date) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date < today || date.getDay() === 0; // Disable past dates and Sundays
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
    };

    if (loading && step === 'service') {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-border">
            {/* Progress Steps */}
            <div className="bg-secondary/30 px-6 py-4 border-b border-border">
                <div className="flex items-center justify-between">
                    {['service', 'datetime', 'details', 'payment', 'confirmation'].map((s, i) => (
                        <div key={s} className="flex items-center">
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                                    step === s
                                        ? 'bg-primary text-primary-foreground'
                                        : [
                                                'service',
                                                'datetime',
                                                'details',
                                                'payment',
                                                'confirmation',
                                            ].indexOf(step) > i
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

                {/* Step 1: Select Service */}
                {step === 'service' && (
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 mb-4 font-display">
                            Wybierz usługę
                        </h2>
                        <div className="space-y-3">
                            {services.map((service) => (
                                <button
                                    key={service.id}
                                    onClick={() => handleServiceSelect(service)}
                                    className="w-full p-4 border border-border rounded-xl hover:border-primary/50 hover:bg-secondary/30 transition-all text-left flex justify-between items-center group"
                                >
                                    <div>
                                        <h3 className="font-medium text-gray-900 group-hover:text-primary transition-colors">
                                            {service.name}
                                        </h3>
                                        <p className="text-sm text-gray-500">
                                            {service.duration_minutes} min
                                        </p>
                                    </div>
                                    <span className="text-primary font-semibold">
                                        {service.price.toFixed(2)} PLN
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2: Select Date & Time */}
                {step === 'datetime' && (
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
                            <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#B29B89] to-accent dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col p-3 md:p-4">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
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
                )}

                {/* Step 3: Customer Details */}
                {step === 'details' && (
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
                                    !bookingData.customer_name ||
                                    !bookingData.customer_email ||
                                    !bookingData.customer_phone
                                }
                                className="w-full py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                            >
                                {loading ? (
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
                )}

                {/* Step 4: Payment */}
                {step === 'payment' && clientSecret && (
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
                )}

                {/* Step 5: Confirmation */}
                {step === 'confirmation' && (
                    <div className="text-center py-8">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Check className="text-green-600" size={32} />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2 font-display">
                            Rezerwacja potwierdzona!
                        </h2>
                        <p className="text-gray-600 mb-4">Dziękujemy za rezerwację</p>

                        <div className="bg-secondary/20 border border-border rounded-lg p-4 text-left max-w-sm mx-auto">
                            <p className="text-sm text-gray-500">Numer rezerwacji</p>
                            <p className="font-mono text-lg font-bold text-primary">
                                {bookingReference}
                            </p>
                            <hr className="my-3 border-border" />
                            <p className="font-medium text-gray-900">{bookingData.service_name}</p>
                            <p className="text-sm text-gray-600">
                                {formatDate(selectedDate)} o {bookingData.booking_time}
                            </p>
                        </div>

                        <p className="text-sm text-gray-500 mt-6">
                            Potwierdzenie zostało wysłane na {bookingData.customer_email}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

// Payment Form Component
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
                // Confirm payment on backend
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
