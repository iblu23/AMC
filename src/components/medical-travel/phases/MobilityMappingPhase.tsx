'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { Car, Accessibility, ShieldCheck, ExternalLink } from 'lucide-react';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassCard } from '../shared/GlassFormElements';
import type {
    MobilityMappingData,
    TransportType,
    AccessibilityRequirements,
    RouteEstimate,
} from '@/domains/medical-travel/types';
import {
    fetchMedicalTravelRouteEstimate,
    getStreetViewImageUrl,
    getStaticRouteImageUrl,
    type MedicalTravelRouteEstimate,
} from '@/domains/medical-travel/services/googleMaps';

const TRANSPORT_OPTIONS: Array<{ value: TransportType; label: string; icon: string }> = [
    { value: 'luxury-suv', label: 'Luxury SUV', icon: '🚙' },
    { value: 'luxury-sedan', label: 'Luxury Sedan', icon: '🚗' },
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

const CLINIC_CITY_TO_AIRPORT: Record<
    string,
    {
        code: string;
        label: string;
        query: string;
    }
> = {
    szczecin: {
        code: 'SZZ',
        label: 'SZZ — Szczecin-Goleniów Airport',
        query: 'Solidarity Szczecin-Goleniów Airport, Poland',
    },
    berlin: {
        code: 'BER',
        label: 'BER — Berlin Brandenburg Airport',
        query: 'Berlin Brandenburg Airport, Germany',
    },
    vienna: {
        code: 'VIE',
        label: 'VIE — Vienna International Airport',
        query: 'Vienna International Airport, Austria',
    },
};

const COUNTRY_TO_FALLBACK_AIRPORT: Record<
    string,
    {
        code: string;
        label: string;
        query: string;
    }
> = {
    poland: {
        code: 'WAW',
        label: 'WAW — Warsaw Chopin Airport',
        query: 'Warsaw Chopin Airport, Poland',
    },
    germany: {
        code: 'BER',
        label: 'BER — Berlin Brandenburg Airport',
        query: 'Berlin Brandenburg Airport, Germany',
    },
    austria: {
        code: 'VIE',
        label: 'VIE — Vienna International Airport',
        query: 'Vienna International Airport, Austria',
    },
};

const DEFAULT_AIRPORT_FALLBACK = {
    code: 'WAW',
    label: 'WAW — Warsaw Chopin Airport',
    query: 'Warsaw Chopin Airport, Poland',
} as const;

export function MobilityMappingPhase() {
    const { t } = useTranslation();
    const { mobilityPlan, destination, updatePhaseData } = useMedicalTravelWizard();

    const [routeEstimate, setRouteEstimate] = useState<MedicalTravelRouteEstimate | null>(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState<string | null>(null);

    const data = mobilityPlan as Partial<MobilityMappingData>;
    const accessibility =
        data.accessibilityRequirements ?? ({} as Partial<AccessibilityRequirements>);

    const dest = useMemo(() => {
        const city = destination.selectedClinic?.city?.trim().toLowerCase() ?? '';
        const country = destination.selectedClinic?.country?.trim().toLowerCase() ?? '';
        const airport =
            CLINIC_CITY_TO_AIRPORT[city] ??
            COUNTRY_TO_FALLBACK_AIRPORT[country] ??
            DEFAULT_AIRPORT_FALLBACK;

        const clinicText =
            destination.selectedClinic?.city && destination.selectedClinic?.country
                ? `${destination.selectedClinic.city}, ${destination.selectedClinic.country}`
                : '';

        const code = airport.code ?? data.destinationLocationCode?.trim() ?? '';
        const label = airport.label ?? (code ? `${code} — Selected Airport` : '');
        const query = airport.query ?? (code ? `${code} airport` : '');

        const hasRoute = !!(query && clinicText);

        return {
            airportCode: code,
            airportLabel: label,
            airportQuery: query,
            clinicText,
            directionsUrl: hasRoute
                ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', origin: query, destination: clinicText, travelmode: 'driving' })}`
                : null,
            staticRouteImageUrl: hasRoute ? getStaticRouteImageUrl(query, clinicText) : null,
            streetViewImageUrl: clinicText ? getStreetViewImageUrl(clinicText) : null,
        };
    }, [
        destination.selectedClinic?.city,
        destination.selectedClinic?.country,
        data.destinationLocationCode,
    ]);

    const mobilityProfile = useMemo<
        'standard' | 'limited-mobility' | 'wheelchair-required' | 'medical-assisted'
    >(() => {
        const selectedVehicle = data.groundTransport?.transfers?.[0]?.vehicleType;

        if (selectedVehicle === 'medical-transport') {
            return 'medical-assisted';
        }

        if (
            selectedVehicle === 'wheelchair-accessible' ||
            accessibility.wheelchairAccess ||
            accessibility.medicalEquipmentSpace
        ) {
            return 'wheelchair-required';
        }

        if (
            accessibility.groundFloorOnly ||
            accessibility.elevatorRequired ||
            accessibility.wideDoorsRequired ||
            accessibility.specialBedding ||
            accessibility.nursingStation
        ) {
            return 'limited-mobility';
        }

        return 'standard';
    }, [accessibility, data.groundTransport?.transfers]);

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

    const isValid = useMemo(() => {
        return !!data.groundTransport?.transfers?.length;
    }, [data.groundTransport?.transfers?.length]);

    useEffect(() => {
        if (!dest.airportQuery || !dest.clinicText) {
            setRouteEstimate(null);
            setRouteError(null);
            return;
        }

        let canceled = false;

        const run = async () => {
            setRouteLoading(true);
            setRouteError(null);

            try {
                const estimate = await fetchMedicalTravelRouteEstimate(
                    dest.airportQuery,
                    dest.clinicText,
                    mobilityProfile
                );

                if (canceled) {
                    return;
                }

                setRouteEstimate(estimate);

                const persistedEstimate: RouteEstimate = {
                    originAddress: estimate.originAddress,
                    destinationAddress: estimate.destinationAddress,
                    distanceMeters: estimate.distanceMeters,
                    distanceText: estimate.distanceText,
                    baseDurationSeconds: estimate.baseDurationSeconds,
                    baseDurationText: estimate.baseDurationText,
                    bufferedDurationSeconds: estimate.bufferedDurationSeconds,
                    bufferedDurationText: estimate.bufferedDurationText,
                    safetyBufferMinutes: estimate.safetyBufferMinutes,
                    mobilityProfile: estimate.mobilityProfile,
                    directions: estimate.directions
                        ? {
                              summary: estimate.directions.summary,
                              polyline: estimate.directions.polyline,
                              mapsUrl: estimate.directions.mapsUrl,
                              steps: estimate.directions.steps,
                          }
                        : null,
                };

                updatePhaseData('mobility-mapping', {
                    routeEstimate: persistedEstimate,
                });
            } catch (error) {
                if (canceled) {
                    return;
                }

                setRouteEstimate(null);
                updatePhaseData('mobility-mapping', {
                    routeEstimate: undefined,
                });
                setRouteError(
                    error instanceof Error
                        ? error.message
                        : t(
                              'medicalTravel.phases.mobility-mapping.routeError',
                              'Unable to load transfer route estimate'
                          )
                );
            } finally {
                if (!canceled) {
                    setRouteLoading(false);
                }
            }
        };

        void run();

        return () => {
            canceled = true;
        };
    }, [dest.clinicText, dest.airportQuery, mobilityProfile, t, updatePhaseData]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.mobility-mapping.title')}
            subtitle={t('medicalTravel.phases.mobility-mapping.subtitle')}
            icon="🚐"
            isValid={isValid}
        >
            <div className="space-y-8">
                {/* Ground Transport */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Car className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.mobility-mapping.groundTransport')}
                        </h3>
                    </div>

                    <div className="mb-4 rounded-xl border border-foreground/10 bg-foreground/5 p-3">
                        <p className="text-xs text-foreground/70 mb-2">
                            {t(
                                'medicalTravel.phases.mobility-mapping.airportTransfer',
                                'Airport to clinic transfer'
                            )}
                        </p>
                        <p className="text-xs text-foreground/50">
                            {dest.airportLabel} →{' '}
                            {destination.selectedClinic?.city ?? 'Clinic location'}
                        </p>

                        {routeLoading && (
                            <p className="text-xs text-foreground/60 mt-2">
                                {t(
                                    'medicalTravel.phases.mobility-mapping.loadingRoute',
                                    'Loading transfer route estimate...'
                                )}
                            </p>
                        )}

                        {!routeLoading && routeEstimate && (
                            <div className="space-y-1.5 text-xs text-foreground/70 mt-2">
                                <p>
                                    {t(
                                        'medicalTravel.phases.mobility-mapping.transferEstimate',
                                        'Airport to clinic estimate'
                                    )}
                                    : {routeEstimate.distanceText}
                                </p>
                                <p>
                                    {t(
                                        'medicalTravel.phases.mobility-mapping.bufferedEta',
                                        'Buffered ETA'
                                    )}
                                    : {routeEstimate.bufferedDurationText}
                                    {routeEstimate.safetyBufferMinutes > 0
                                        ? ` (+${routeEstimate.safetyBufferMinutes} min safety buffer)`
                                        : ''}
                                </p>
                                <p className="text-foreground/50">
                                    {t(
                                        'medicalTravel.phases.mobility-mapping.baseEta',
                                        'Base travel time'
                                    )}
                                    : {routeEstimate.baseDurationText}
                                </p>
                            </div>
                        )}

                        {!routeLoading && routeError && (
                            <p className="text-xs text-red-600 dark:text-red-300 mt-2">
                                {routeError}
                            </p>
                        )}
                    </div>

                    {dest.staticRouteImageUrl && (
                        <div className="mb-4 space-y-2">
                            <div className="overflow-hidden rounded-xl border border-foreground/10">
                                <Image
                                    src={dest.staticRouteImageUrl}
                                    alt={t(
                                        'medicalTravel.phases.mobility-mapping.liveMap',
                                        'Transfer route map'
                                    )}
                                    width={960}
                                    height={400}
                                    className="h-56 w-full object-cover"
                                    unoptimized
                                />
                            </div>

                            {dest.directionsUrl && (
                                <a
                                    href={dest.directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 px-3 py-1.5 text-[11px] font-medium tracking-wider uppercase text-foreground/70 hover:text-foreground hover:border-foreground/25 transition-colors"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {t(
                                        'medicalTravel.phases.mobility-mapping.openInGoogleMaps',
                                        'Open in Google Maps'
                                    )}
                                </a>
                            )}

                            {routeEstimate?.directions?.steps?.length ? (
                                <div className="rounded-xl border border-foreground/10 bg-foreground/5 p-3">
                                    <p className="mb-2 text-[11px] font-medium tracking-wider uppercase text-foreground/60">
                                        {t(
                                            'medicalTravel.phases.mobility-mapping.routeSteps',
                                            'Driver route steps'
                                        )}
                                    </p>
                                    <ul className="space-y-1.5 text-xs text-foreground/70">
                                        {routeEstimate.directions.steps
                                            .slice(0, 4)
                                            .map((step, index) => (
                                                <li key={`${step.instruction}-${index}`}>
                                                    {index + 1}. {step.instruction} (
                                                    {step.distanceText}, {step.durationText})
                                                </li>
                                            ))}
                                    </ul>
                                </div>
                            ) : null}

                            {dest.streetViewImageUrl ? (
                                <div className="overflow-hidden rounded-xl border border-foreground/10">
                                    <Image
                                        src={dest.streetViewImageUrl}
                                        alt={t(
                                            'medicalTravel.phases.mobility-mapping.streetViewAlt',
                                            'Street View of the clinic drop-off area'
                                        )}
                                        width={960}
                                        height={540}
                                        className="h-52 w-full object-cover"
                                        unoptimized
                                    />
                                    <div className="border-t border-foreground/10 bg-foreground/5 px-3 py-2 text-[11px] text-foreground/60">
                                        {t(
                                            'medicalTravel.phases.mobility-mapping.streetViewCaption',
                                            'Pre-arrival familiarity: clinic drop-off street view'
                                        )}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    )}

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
