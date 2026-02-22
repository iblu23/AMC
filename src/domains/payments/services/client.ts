import { adminApi } from '@/services/adminApi';

export async function createPaymentIntent(bookingId: number) {
    return adminApi.createPaymentIntent(bookingId);
}

export async function confirmPayment(paymentIntentId: string) {
    return adminApi.confirmPayment(paymentIntentId);
}
