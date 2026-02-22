export interface CreatePaymentIntentInput {
    booking_id: number;
}

export interface PaymentIntentResponse {
    clientSecret: string | null;
    paymentIntentId: string;
    amount: number;
    currency: string;
}
