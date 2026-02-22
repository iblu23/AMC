export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';

export interface BookingQueryParams {
    status?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    sortBy?: string | null;
    sortOrder?: string | null;
    page?: string | null;
    limit?: string | null;
}

export interface CreateBookingInput {
    service_id: number;
    staff_id?: number | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    booking_date: string;
    booking_time: string;
    notes?: string;
}

export interface BookingRecord {
    id: number;
    booking_reference: string;
    service_id: number;
    staff_id?: number | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    booking_date: string;
    booking_time: string;
    duration_minutes: number;
    notes?: string | null;
    amount: number;
}
