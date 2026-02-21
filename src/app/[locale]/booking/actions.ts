'use server';

import { z } from 'zod';

const BookingSchema = z.object({
    service_id: z.number().int().positive(),
    staff_id: z.number().int().positive().optional(),
    booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    booking_time: z.string().regex(/^\d{2}:\d{2}$/),
    customer_name: z.string().min(2).max(100),
    customer_email: z.string().email(),
    customer_phone: z.string().min(7).max(20),
    notes: z.string().max(1000).optional(),
    payment_method: z.enum(['stripe', 'cash']).optional(),
});

export type BookingFormData = z.infer<typeof BookingSchema>;

export interface BookingActionResult {
    success: boolean;
    data?: {
        booking_reference: string;
        client_secret?: string;
    };
    error?: string;
    fieldErrors?: Partial<Record<keyof BookingFormData, string>>;
}

export async function createBookingAction(
    formData: BookingFormData
): Promise<BookingActionResult> {
    const parsed = BookingSchema.safeParse(formData);

    if (!parsed.success) {
        const fieldErrors: Partial<Record<keyof BookingFormData, string>> = {};
        for (const issue of parsed.error.issues) {
            const field = issue.path[0] as keyof BookingFormData;
            if (field) fieldErrors[field] = issue.message;
        }
        return { success: false, error: 'Validation failed', fieldErrors };
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

    try {
        const res = await fetch(`${apiUrl}/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed.data),
            cache: 'no-store',
        });

        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            return {
                success: false,
                error: (body as { error?: string }).error || `Server error ${res.status}`,
            };
        }

        const body = await res.json();
        return {
            success: true,
            data: {
                booking_reference: body.data?.booking_reference ?? body.booking_reference ?? '',
                client_secret: body.data?.client_secret ?? body.client_secret,
            },
        };
    } catch (err) {
        return {
            success: false,
            error: err instanceof Error ? err.message : 'Network error',
        };
    }
}

export async function cancelBookingAction(
    bookingReference: string
): Promise<{ success: boolean; error?: string }> {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

    try {
        const res = await fetch(`${apiUrl}/bookings/${bookingReference}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
        });

        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            return {
                success: false,
                error: (body as { error?: string }).error || `Server error ${res.status}`,
            };
        }

        return { success: true };
    } catch (err) {
        return {
            success: false,
            error: err instanceof Error ? err.message : 'Network error',
        };
    }
}
