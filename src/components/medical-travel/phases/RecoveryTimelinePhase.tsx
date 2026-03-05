'use client';

import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Heart, AlertTriangle, Phone, CheckCircle2, FileDown } from 'lucide-react';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassInput, GlassCard } from '../shared/GlassFormElements';
import type { RecoveryTimelineData, RecoveryPhase } from '@/domains/medical-travel/types';

const RECOVERY_PHASES: RecoveryPhase[] = [
    {
        name: 'Immediate Post-Op',
        startDay: 0,
        endDay: 1,
        description: 'Hospital or clinic monitoring with professional nursing care',
        activities: ['Bed rest', 'Vital monitoring', 'Pain management'],
        restrictions: ['No physical activity', 'Limited movement', 'Clear liquid diet initially'],
        warningSignals: [
            'Excessive bleeding',
            'High fever',
            'Severe pain not managed by medication',
        ],
    },
    {
        name: 'Early Recovery',
        startDay: 2,
        endDay: 5,
        description: 'Transfer to recovery accommodation with daily medical check-ups',
        activities: ['Gentle walking', 'Prescribed exercises', 'Wound care routine'],
        restrictions: ['No heavy lifting', 'No driving', 'Avoid direct sunlight on incisions'],
        warningSignals: ['Increased swelling', 'Wound discharge', 'Persistent nausea'],
    },
    {
        name: 'Hotel Recovery',
        startDay: 6,
        endDay: 10,
        description: 'Continued recovery with reducing medical oversight',
        activities: ['Light walks', 'Sightseeing (gentle)', 'Follow-up appointments'],
        restrictions: ['No swimming', 'No strenuous exercise', 'Compression garments required'],
        warningSignals: [
            'Reopening of incisions',
            'Unusual bruising patterns',
            'Shortness of breath',
        ],
    },
    {
        name: 'Travel Clearance',
        startDay: 11,
        endDay: 14,
        description: 'Final assessments and clearance for return travel',
        activities: ['Final medical review', 'Document collection', 'Travel preparation'],
        restrictions: [
            'Seat positioning guidelines for flights',
            'Avoid cabin pressure changes if indicated',
        ],
        warningSignals: ['Any new symptoms', 'Signs of DVT', 'Infection indicators'],
    },
];

export function RecoveryTimelinePhase() {
    const { t } = useTranslation();
    const { recoveryTimeline, updatePhaseData, nextPhase, errors, setSubmitting } =
        useMedicalTravelWizard();

    const data = recoveryTimeline as Partial<RecoveryTimelineData>;

    const updateEmergency = useCallback(
        (field: string, value: string) => {
            updatePhaseData('recovery-timeline', {
                emergencyProtocol: {
                    ...data.emergencyProtocol,
                    [field]: value,
                },
            });
        },
        [updatePhaseData, data.emergencyProtocol]
    );

    const handleGenerateDossier = useCallback(() => {
        setSubmitting(true);
        updatePhaseData('recovery-timeline', {
            phases: RECOVERY_PHASES,
        });
        setTimeout(() => {
            nextPhase();
            setSubmitting(false);
        }, 2000);
    }, [nextPhase, setSubmitting, updatePhaseData]);

    const isValid = useMemo(() => {
        return !!(
            data.emergencyProtocol?.localEmergencyNumber &&
            data.emergencyProtocol?.clinicEmergencyLine
        );
    }, [data.emergencyProtocol]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.recovery-timeline.title')}
            subtitle={t('medicalTravel.phases.recovery-timeline.subtitle')}
            icon="💊"
            isValid={isValid}
            nextLabel={t('medicalTravel.wizard.generateDossier')}
            onNext={handleGenerateDossier}
        >
            <div className="space-y-8">
                {/* Recovery Timeline Visual */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Heart className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.recovery-timeline.recoveryPhases')}
                        </h3>
                    </div>

                    <div className="relative">
                        {/* Timeline line */}
                        <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-[var(--beige-richest-hex,#cea277)]/30 via-[var(--beige-richest-hex,#cea277)]/15 to-transparent" />

                        <div className="space-y-4">
                            {RECOVERY_PHASES.map((phase, index) => (
                                <motion.div
                                    key={phase.name}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.15, duration: 0.4 }}
                                    className="relative pl-14"
                                >
                                    {/* Timeline dot */}
                                    <div className="absolute left-4 top-5 w-5 h-5 rounded-full bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[var(--beige-rich-hex,#c9a97e)] flex items-center justify-center shadow-sm">
                                        <span className="text-[8px] font-bold text-white">
                                            {index + 1}
                                        </span>
                                    </div>

                                    <GlassCard>
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-sm font-semibold text-foreground">
                                                    {phase.name}
                                                </h4>
                                                <span className="text-[10px] font-medium tracking-wider uppercase text-[var(--beige-richest-hex,#cea277)]">
                                                    {t('medicalTravel.labels.day')} {phase.startDay}
                                                    –{phase.endDay}
                                                </span>
                                            </div>

                                            <p className="text-xs text-foreground/60">
                                                {phase.description}
                                            </p>

                                            {/* Activities */}
                                            <div>
                                                <p className="text-[10px] font-medium tracking-wider uppercase text-green-600 dark:text-green-400 mb-1.5">
                                                    {t('medicalTravel.labels.activities')}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {phase.activities.map((a) => (
                                                        <span
                                                            key={a}
                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-300 border border-green-200/30 dark:border-green-800/20"
                                                        >
                                                            <CheckCircle2 className="w-2.5 h-2.5" />
                                                            {a}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Warning Signals */}
                                            <div>
                                                <p className="text-[10px] font-medium tracking-wider uppercase text-amber-600 dark:text-amber-400 mb-1.5">
                                                    {t('medicalTravel.labels.warningSignals')}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {phase.warningSignals.map((w) => (
                                                        <span
                                                            key={w}
                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-300 border border-amber-200/30 dark:border-amber-800/20"
                                                        >
                                                            <AlertTriangle className="w-2.5 h-2.5" />
                                                            {w}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </GlassCard>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Emergency Contacts */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Phone className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.recovery-timeline.emergencyContacts')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <GlassInput
                            label={t('medicalTravel.fields.localEmergencyNumber')}
                            id="local-emergency"
                            value={data.emergencyProtocol?.localEmergencyNumber ?? ''}
                            onChange={(v) => updateEmergency('localEmergencyNumber', v)}
                            placeholder="112"
                            required
                            error={errors['emergencyProtocol.localEmergencyNumber']}
                        />
                        <GlassInput
                            label={t('medicalTravel.fields.clinicEmergencyLine')}
                            id="clinic-emergency"
                            value={data.emergencyProtocol?.clinicEmergencyLine ?? ''}
                            onChange={(v) => updateEmergency('clinicEmergencyLine', v)}
                            placeholder="+48 XXX XXX XXX"
                            required
                            error={errors['emergencyProtocol.clinicEmergencyLine']}
                        />
                        <GlassInput
                            label={t('medicalTravel.fields.coordinatorPhone')}
                            id="coordinator-phone"
                            value={data.emergencyProtocol?.coordinatorPhone ?? ''}
                            onChange={(v) => updateEmergency('coordinatorPhone', v)}
                            placeholder="+48 XXX XXX XXX"
                        />
                        <GlassInput
                            label={t('medicalTravel.fields.insuranceEmergencyLine')}
                            id="insurance-emergency"
                            value={data.emergencyProtocol?.insuranceEmergencyLine ?? ''}
                            onChange={(v) => updateEmergency('insuranceEmergencyLine', v)}
                            placeholder="+1 XXX XXX XXXX"
                        />
                    </div>
                </section>

                {/* Generate Dossier CTA */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)]/5 to-[var(--beige-cashmere-hex,#f0e8ef)]/10 border border-[var(--beige-richest-hex,#cea277)]/15">
                    <FileDown className="w-5 h-5 text-[var(--beige-richest-hex,#cea277)] mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-sm font-medium text-foreground mb-1">
                            {t('medicalTravel.phases.recovery-timeline.dossierReady')}
                        </p>
                        <p className="text-xs text-foreground/50 leading-relaxed">
                            {t('medicalTravel.phases.recovery-timeline.dossierDescription')}
                        </p>
                    </div>
                </div>
            </div>
        </PhaseLayout>
    );
}
