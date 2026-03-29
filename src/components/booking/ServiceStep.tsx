import { ChevronRight } from 'lucide-react';
import type { ServiceStepProps } from './types';

export default function ServiceStep({
    services,
    bookingData,
    setBookingData,
    setStep,
}: ServiceStepProps) {
    const handleServiceSelect = (service: (typeof services)[0]) => {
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
            <h2 className="text-xl font-semibold text-[hsl(var(--foreground))] mb-1 font-display tracking-tight">
                Wybierz usługę
            </h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6 tracking-wide">
                Wybierz zabieg, na który chcesz się umówić
            </p>

            <div className="space-y-4">
                {services.map((service) => (
                    <button
                        key={service.id}
                        onClick={() => handleServiceSelect(service)}
                        className="
                            w-full relative group text-left
                            rounded-2xl border border-[hsl(var(--border)/0.5)]
                            bg-[hsl(var(--card)/var(--card-opacity,0.5))] glass-engine
                            fine-pointer:hover:border-[hsl(var(--primary)/0.6)]
                            fine-pointer:hover:shadow-[0_8px_30px_hsl(var(--primary)/0.12)]
                            fine-pointer:hover:-translate-y-1
                            transition-[transform,opacity,box-shadow,border-color,background-color]
                            duration-motion-micro ease-motion-standard motion-reduce:transition-none
                            overflow-hidden
                        "
                    >
                        {/* Ambient inner glow on hover */}
                        <div className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--primary)/0.03)] to-transparent opacity-0 fine-pointer:group-hover:opacity-100 transition-opacity duration-motion-micro ease-motion-standard motion-reduce:transition-none pointer-events-none" />

                        {/* Top inner gradient border for metallic feel */}
                        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary)/0.2)] to-transparent opacity-0 fine-pointer:group-hover:opacity-100 transition-opacity duration-motion-micro ease-motion-standard motion-reduce:transition-none pointer-events-none" />

                        {/* Left accent bar */}
                        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-[hsl(var(--primary)/0.2)] fine-pointer:group-hover:bg-[hsl(var(--primary))] fine-pointer:group-hover:shadow-[0_0_12px_hsl(var(--primary)/0.6)] transition-[transform,opacity,box-shadow,background-color] duration-motion-micro ease-motion-standard motion-reduce:transition-none" />

                        <div className="flex items-center justify-between px-6 py-5 relative z-10">
                            <div className="pl-2">
                                <h3 className="font-medium text-[hsl(var(--foreground))] fine-pointer:group-hover:text-[hsl(var(--primary))] transition-colors duration-motion-micro ease-motion-standard motion-reduce:transition-none tracking-tight">
                                    {service.name}
                                </h3>
                                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 tracking-wider uppercase">
                                    {service.duration_minutes} min
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-[hsl(var(--primary))] font-semibold tabular-nums tracking-tight">
                                    {service.price.toFixed(2)} PLN
                                </span>
                                <ChevronRight
                                    size={16}
                                    className="text-[hsl(var(--muted-foreground))] fine-pointer:group-hover:text-[hsl(var(--primary))] fine-pointer:group-hover:translate-x-1 transition-[transform,color] duration-motion-micro ease-motion-standard motion-reduce:transition-none"
                                />
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
