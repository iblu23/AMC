import { adminApi } from '@/services/adminApi';
import type { CreateBookingInput } from '../types';

export async function createBooking(input: CreateBookingInput) {
    return adminApi.createBooking({
        ...input,
        staff_id: input.staff_id ?? undefined,
    });
}

export async function getAvailableSlots(serviceId: number, date: string) {
    return adminApi.getAvailableSlots(date, serviceId);
}
