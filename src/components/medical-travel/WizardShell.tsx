'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MOTION_EASING } from '@/motion/tokens';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { WizardPhaseIndicator } from './WizardPhaseIndicator';
import { CostComparisonWidget } from './CostComparisonWidget';
import { MedicalAssessmentPhase } from './phases/MedicalAssessmentPhase';
import { DestinationSelectionPhase } from './phases/DestinationSelectionPhase';
import { TemporalPlanningPhase } from './phases/TemporalPlanningPhase';
import { MobilityMappingPhase } from './phases/MobilityMappingPhase';
import { RecoveryTimelinePhase } from './phases/RecoveryTimelinePhase';
import type { WizardPhase } from '@/domains/medical-travel/types';

const PHASE_COMPONENTS: Record<WizardPhase, React.ComponentType> = {
    'medical-assessment': MedicalAssessmentPhase,
    'destination-selection': DestinationSelectionPhase,
    'temporal-planning': TemporalPlanningPhase,
    'mobility-mapping': MobilityMappingPhase,
    'recovery-timeline': RecoveryTimelinePhase,
};

export function WizardShell() {
    const { t } = useTranslation();
    const { currentPhase, completedPhases, isSubmitting } = useMedicalTravelWizard();
    const ActivePhase = PHASE_COMPONENTS[currentPhase];

    return (
        <div className="w-full max-w-5xl mx-auto">
            {/* Phase Indicator */}
            <WizardPhaseIndicator currentPhase={currentPhase} completedPhases={completedPhases} />

            {/* Phase Content with Page Transition */}
            <div className="mt-8 relative min-h-[480px]">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentPhase}
                        initial={{ opacity: 0, x: 40, filter: 'blur(4px)' }}
                        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, x: -40, filter: 'blur(4px)' }}
                        transition={{
                            duration: 0.42,
                            ease: MOTION_EASING.standard,
                        }}
                    >
                        <ActivePhase />
                    </motion.div>
                </AnimatePresence>

                {/* Cost Comparison Widget — renders after medical-assessment phase is complete */}
                <div className="mt-6">
                    <CostComparisonWidget />
                </div>

                {/* Submitting Overlay */}
                <AnimatePresence>
                    {isSubmitting && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-50 flex items-center justify-center rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-sm"
                        >
                            <div className="flex flex-col items-center gap-4">
                                <motion.div
                                    className="w-10 h-10 rounded-full border-2 border-transparent"
                                    style={{
                                        borderTopColor: 'var(--beige-richest-hex, #cea277)',
                                        borderRightColor: 'var(--beige-richest-hex, #cea277)',
                                    }}
                                    animate={{ rotate: 360 }}
                                    transition={{
                                        duration: 1,
                                        repeat: Infinity,
                                        ease: 'linear',
                                    }}
                                />
                                <p className="text-sm tracking-widest uppercase text-foreground/60">
                                    {t('medicalTravel.wizard.processing')}
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
