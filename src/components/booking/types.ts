import type { Service, TimeSlot } from '../../services/adminApi';

export type BookingStep = 'service' | 'datetime' | 'details' | 'payment' | 'confirmation';

export interface BookingData {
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

export const INITIAL_BOOKING_DATA: BookingData = {
    service_id: null,
    service_name: '',
    service_price: 0,
    booking_date: '',
    booking_time: '',
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    notes: '',
};

export const STEP_ORDER: BookingStep[] = ['service', 'datetime', 'details', 'payment', 'confirmation'];

export interface StepProps {
    bookingData: BookingData;
    setBookingData: React.Dispatch<React.SetStateAction<BookingData>>;
    setStep: (step: BookingStep) => void;
    loading: boolean;
    setLoading: React.Dispatch<React.SetStateAction<boolean>>;
    error: string;
    setError: React.Dispatch<React.SetStateAction<string>>;
}

export interface ServiceStepProps extends StepProps {
    services: Service[];
}

export interface DateTimeStepProps extends StepProps {
    selectedDate: Date;
    setSelectedDate: React.Dispatch<React.SetStateAction<Date>>;
    currentMonth: Date;
    setCurrentMonth: React.Dispatch<React.SetStateAction<Date>>;
    availableSlots: TimeSlot[];
}

export interface DetailsStepProps extends StepProps {
    selectedDate: Date;
}

export interface PaymentStepProps extends StepProps {
    clientSecret: string;
    selectedDate: Date;
}

export interface ConfirmationStepProps {
    bookingData: BookingData;
    bookingReference: string;
    selectedDate: Date;
}

// Calendar helpers
export const getDaysInMonth = (date: Date): (Date | null)[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: (Date | null)[] = [];

    for (let i = 0; i < firstDay.getDay(); i++) {
        days.push(null);
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
        days.push(new Date(year, month, i));
    }

    return days;
};

export const isDateDisabled = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today || date.getDay() === 0;
};

export const formatDate = (date: Date): string => {
    return date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
};
