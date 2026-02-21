'use client';

import type { ServiceStepProps } from './types';

export default function ServiceStep({ services, bookingData, setBookingData, setStep }: ServiceStepProps) {
    const handleServiceSelect = (service: typeof services[0]) => {
        setBookingData({
            ...bookingData,
            service_id: service.id,
            service_name: service.name,
            service_price: service.price,
        });
        setStep('datetime');
    };

    return (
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
    );
}
