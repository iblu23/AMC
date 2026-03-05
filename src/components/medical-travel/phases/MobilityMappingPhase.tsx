'use client';

import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plane, Car, Accessibility, ShieldCheck } from 'lucide-react';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassCard } from '../shared/GlassFormElements';
import type {
    MobilityMappingData,
    CabinClass,
    TransportType,
    AccessibilityRequirements,
} from '@/domains/medical-travel/types';

const CABIN_OPTIONS: Array<{ value: CabinClass; label: string; description: string }> = [
    {
        value: 'business',
        label: 'Business Class',
        description: 'Flat-bed seats, priority boarding, lounge access',
    },
    {
        value: 'first',
        label: 'First Class',
        description: 'Private suites, gourmet dining, shower facilities',
    },
    {
        value: 'private-jet',
        label: 'Private Aviation',
        description: 'Door-to-door medical transport, fully customizable',
    },
];

const TRANSPORT_OPTIONS: Array<{ value: TransportType; label: string; icon: string }> = [
    { value: 'luxury-sedan', label: 'Luxury Sedan', icon: '🚗' },
    { value: 'luxury-suv', label: 'Luxury SUV', icon: '🚙' },
    { value: 'wheelchair-accessible', label: 'Wheelchair Accessible', icon: '♿' },
    { value: 'medical-transport', label: 'Medical Transport', icon: '🚑' },
    { value: 'helicopter', label: 'Helicopter Transfer', icon: '🚁' },
];

const ACCESSIBILITY_FEATURES: Array<{
    key: keyof AccessibilityRequirements;
    label: string;
    icon: string;
}> = [
    { key: 'wheelchairAccess', label: 'Wheelchair Access', icon: '♿' },
    { key: 'groundFloorOnly', label: 'Ground Floor Only', icon: '🏢' },
    { key: 'elevatorRequired', label: 'Elevator Required', icon: '🛗' },
    { key: 'wideDoorsRequired', label: 'Wide Doors Required', icon: '🚪' },
    { key: 'nursingStation', label: 'In-Suite Nursing Station', icon: '👩‍⚕️' },
    { key: 'airFiltration', label: 'Hospital-Grade Air Filtration', icon: '🌬️' },
    { key: 'medicalEquipmentSpace', label: 'Medical Equipment Space', icon: '🏥' },
    { key: 'specialBedding', label: 'Recovery-Grade Bedding', icon: '🛏️' },
];

export function MobilityMappingPhase() {
    const { t } = useTranslation();
    const { mobilityPlan, updatePhaseData } = useMedicalTravelWizard();

    const data = mobilityPlan as Partial<MobilityMappingData>;
    const accessibility =
        data.accessibilityRequirements ?? ({} as Partial<AccessibilityRequirements>);

    const updateFlight = useCallback(
        (field: string, value: unknown) => {
            updatePhaseData('mobility-mapping', {
                flightPlan: { ...data.flightPlan, [field]: value },
            });
        },
        [updatePhaseData, data.flightPlan]
    );

    const toggleAccessibility = useCallback(
        (key: keyof AccessibilityRequirements) => {
            updatePhaseData('mobility-mapping', {
                accessibilityRequirements: {
                    ...accessibility,
                    [key]: !accessibility[key],
                },
            });
        },
        [updatePhaseData, accessibility]
    );

    const selectedCabin = data.flightPlan?.cabinClass;

    const isValid = useMemo(() => !!selectedCabin, [selectedCabin]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.mobility-mapping.title')}
            subtitle={t('medicalTravel.phases.mobility-mapping.subtitle')}
            icon="✈️"
            isValid={isValid}
        >
            <div className="space-y-8">
                {/* Flight Class Selection */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Plane className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.mobility-mapping.flightClass')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {CABIN_OPTIONS.map((opt) => (
                            <GlassCard
                                key={opt.value}
                                selected={selectedCabin === opt.value}
                                onClick={() => updateFlight('cabinClass', opt.value)}
                            >
                                <div className="text-center space-y-2">
                                    <p className="text-sm font-semibold text-foreground">
                                        {opt.label}
                                    </p>
                                    <p className="text-[10px] text-foreground/50 leading-relaxed">
                                        {opt.description}
                                    </p>
                                </div>
                            </GlassCard>
                        ))}
                    </div>
                </section>

                {/* Ground Transport */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Car className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.mobility-mapping.groundTransport')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {TRANSPORT_OPTIONS.map((opt) => {
                            const isSelected = data.groundTransport?.transfers?.some(
                                (tr) => tr.vehicleType === opt.value
                            );
                            return (
                                <GlassCard
                                    key={opt.value}
                                    selected={isSelected}
                                    onClick={() => {
                                        updatePhaseData('mobility-mapping', {
                                            groundTransport: {
                                                ...data.groundTransport,
                                                transfers: [
                                                    {
                                                        id: opt.value,
                                                        from: {
                                                            name: 'Airport',
                                                            address: '',
                                                            coordinates: {
                                                                latitude: 0,
                                                                longitude: 0,
                                                            },
                                                            type: 'airport' as const,
                                                        },
                                                        to: {
                                                            name: 'Hotel',
                                                            address: '',
                                                            coordinates: {
                                                                latitude: 0,
                                                                longitude: 0,
                                                            },
                                                            type: 'hotel' as const,
                                                        },
                                                        scheduledTime: '',
                                                        vehicleType: opt.value,
                                                        estimatedDuration: 0,
                                                        trafficBuffer: 15,
                                                        cost: { amount: 0, currency: 'EUR' },
                                                    },
                                                ],
                                            },
                                        });
                                    }}
                                >
                                    <div className="text-center space-y-1">
                                        <span className="text-xl" role="img" aria-hidden="true">
                                            {opt.icon}
                                        </span>
                                        <p className="text-xs font-medium text-foreground">
                                            {opt.label}
                                        </p>
                                    </div>
                                </GlassCard>
                            );
                        })}
                    </div>
                </section>

                {/* Accommodation Accessibility */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Accessibility className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.mobility-mapping.accessibilityNeeds')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {ACCESSIBILITY_FEATURES.map((feat) => (
                            <GlassCard
                                key={feat.key}
                                selected={!!accessibility[feat.key]}
                                onClick={() => toggleAccessibility(feat.key)}
                            >
                                <div className="text-center space-y-1">
                                    <span className="text-lg" role="img" aria-hidden="true">
                                        {feat.icon}
                                    </span>
                                    <p className="text-[10px] font-medium text-foreground leading-tight">
                                        {feat.label}
                                    </p>
                                </div>
                            </GlassCard>
                        ))}
                    </div>
                </section>

                {/* Medical Clearance Note */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--beige-richest-hex,#cea277)]/5 border border-[var(--beige-richest-hex,#cea277)]/10">
                    <ShieldCheck className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)] mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-foreground/60 leading-relaxed">
                        {t('medicalTravel.phases.mobility-mapping.clearanceNote')}
                    </p>
                </div>
            </div>
        </PhaseLayout>
    );
}
