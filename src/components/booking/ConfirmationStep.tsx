import { Check } from 'lucide-react';
import { formatDate, type ConfirmationStepProps } from './types';

export default function ConfirmationStep({
    bookingData, bookingReference, selectedDate,
}: ConfirmationStepProps) {
    return (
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
    );
}
