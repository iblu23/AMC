'use client';

import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { MapPin, Shield, Star, Search, Globe } from 'lucide-react';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassInput, GlassCard } from '../shared/GlassFormElements';
import type { ClinicProfile, DestinationSelectionData } from '@/domains/medical-travel/types';

const FEATURED_CLINICS: ClinicProfile[] = [
    {
        id: 'amc-szczecin',
        name: 'Art Medical Center',
        country: 'Poland',
        city: 'Szczecin',
        accreditations: [
            {
                body: 'Ministry of Health Poland',
                accreditationId: 'MH-PL-2024-0847',
                validUntil: '2027-06-30',
                status: 'active',
            },
        ],
        specialties: [
            'Plastic Surgery',
            'Rhinoplasty',
            'Breast Augmentation',
            'Facelift',
            'Body Contouring',
        ],
        rating: 4.9,
        reviewCount: 1240,
        coordinates: { latitude: 53.4285, longitude: 14.5528 },
        timezone: 'Europe/Warsaw',
        partnered: true,
        tier: 'elite',
    },
    {
        id: 'clinic-berlin',
        name: 'Charité Medical Excellence',
        country: 'Germany',
        city: 'Berlin',
        accreditations: [
            {
                body: 'JCI',
                accreditationId: 'JCI-DE-2025-1102',
                validUntil: '2028-03-15',
                status: 'active',
            },
        ],
        specialties: ['Cardiac Surgery', 'Oncology', 'Neurosurgery', 'Orthopedics'],
        rating: 4.8,
        reviewCount: 3200,
        coordinates: { latitude: 52.526, longitude: 13.3777 },
        timezone: 'Europe/Berlin',
        partnered: true,
        tier: 'elite',
    },
    {
        id: 'clinic-vienna',
        name: 'Vienna Private Clinic',
        country: 'Austria',
        city: 'Vienna',
        accreditations: [
            {
                body: 'JCI',
                accreditationId: 'JCI-AT-2024-0921',
                validUntil: '2027-09-01',
                status: 'active',
            },
        ],
        specialties: ['Orthopedics', 'Rehabilitation', 'Ophthalmology', 'Dental'],
        rating: 4.7,
        reviewCount: 890,
        coordinates: { latitude: 48.2082, longitude: 16.3738 },
        timezone: 'Europe/Vienna',
        partnered: true,
        tier: 'premium',
    },
];

export function DestinationSelectionPhase() {
    const { t } = useTranslation();
    const { destination, updatePhaseData } = useMedicalTravelWizard();
    const [searchQuery, setSearchQuery] = useState('');

    const data = destination as Partial<DestinationSelectionData>;

    const filteredClinics = useMemo(() => {
        if (!searchQuery.trim()) return FEATURED_CLINICS;
        const query = searchQuery.toLowerCase();
        return FEATURED_CLINICS.filter(
            (c) =>
                c.name.toLowerCase().includes(query) ||
                c.city.toLowerCase().includes(query) ||
                c.country.toLowerCase().includes(query) ||
                c.specialties.some((s) => s.toLowerCase().includes(query))
        );
    }, [searchQuery]);

    const selectClinic = useCallback(
        (clinic: ClinicProfile) => {
            updatePhaseData('destination-selection', {
                selectedClinic: clinic,
            });
        },
        [updatePhaseData]
    );

    const isValid = useMemo(() => !!data.selectedClinic?.id, [data.selectedClinic]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.destination-selection.title')}
            subtitle={t('medicalTravel.phases.destination-selection.subtitle')}
            icon="🏥"
            isValid={isValid}
        >
            <div className="space-y-6">
                {/* Search */}
                <GlassInput
                    label={t('medicalTravel.fields.searchClinics')}
                    id="clinic-search"
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder={t('medicalTravel.fields.searchClinicsPlaceholder')}
                    icon={<Search className="w-4 h-4" />}
                />

                {/* Clinic Cards */}
                <div className="space-y-4">
                    {filteredClinics.map((clinic, index) => (
                        <motion.div
                            key={clinic.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.1 }}
                        >
                            <GlassCard
                                selected={data.selectedClinic?.id === clinic.id}
                                onClick={() => selectClinic(clinic)}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                                    {/* Clinic Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="text-base font-semibold text-foreground truncate">
                                                {clinic.name}
                                            </h4>
                                            {clinic.tier === 'elite' && (
                                                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-[var(--beige-rich-hex,#c9a97e)] text-white">
                                                    {t('medicalTravel.labels.elite')}
                                                </span>
                                            )}
                                            {clinic.partnered && (
                                                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-medium tracking-wider uppercase bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800">
                                                    {t('medicalTravel.labels.partner')}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3 text-xs text-foreground/50 mb-3">
                                            <span className="flex items-center gap-1">
                                                <MapPin className="w-3 h-3" />
                                                {clinic.city}, {clinic.country}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Globe className="w-3 h-3" />
                                                {clinic.timezone}
                                            </span>
                                        </div>

                                        {/* Specialties */}
                                        <div className="flex flex-wrap gap-1.5 mb-3">
                                            {clinic.specialties.slice(0, 4).map((s) => (
                                                <span
                                                    key={s}
                                                    className="px-2 py-0.5 rounded-full text-[10px] font-medium tracking-wide bg-foreground/5 text-foreground/60"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                            {clinic.specialties.length > 4 && (
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium text-foreground/40">
                                                    +{clinic.specialties.length - 4}
                                                </span>
                                            )}
                                        </div>

                                        {/* Accreditations */}
                                        <div className="flex items-center gap-2">
                                            <Shield className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                                            {clinic.accreditations
                                                .filter((a) => a.status === 'active')
                                                .map((a) => (
                                                    <span
                                                        key={a.accreditationId}
                                                        className="text-[10px] font-medium text-green-700 dark:text-green-300"
                                                    >
                                                        {a.body} —{' '}
                                                        {t('medicalTravel.labels.verified')}
                                                    </span>
                                                ))}
                                        </div>
                                    </div>

                                    {/* Rating */}
                                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                        <div className="flex items-center gap-1">
                                            <Star className="w-4 h-4 fill-[var(--beige-richest-hex,#cea277)] text-[var(--beige-richest-hex,#cea277)]" />
                                            <span className="text-lg font-semibold text-foreground">
                                                {clinic.rating}
                                            </span>
                                        </div>
                                        <span className="text-[10px] text-foreground/40">
                                            {clinic.reviewCount.toLocaleString()}{' '}
                                            {t('medicalTravel.labels.reviews')}
                                        </span>
                                    </div>
                                </div>
                            </GlassCard>
                        </motion.div>
                    ))}
                </div>

                {filteredClinics.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-sm text-foreground/40">
                            {t('medicalTravel.phases.destination-selection.noResults')}
                        </p>
                    </div>
                )}
            </div>
        </PhaseLayout>
    );
}
