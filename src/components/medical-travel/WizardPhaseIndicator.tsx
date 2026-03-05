'use client';

import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { MOTION_EASING } from '@/motion/tokens';
import { getPhaseIndex } from '@/domains/medical-travel/services';
import { WIZARD_PHASES, type WizardPhase } from '@/domains/medical-travel/types';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';

interface WizardPhaseIndicatorProps {
    currentPhase: WizardPhase;
    completedPhases: WizardPhase[];
}

const PHASE_ICONS: Record<WizardPhase, string> = {
    'medical-assessment': '🩺',
    'destination-selection': '🏥',
    'temporal-planning': '📅',
    'mobility-mapping': '✈️',
    'recovery-timeline': '💊',
};

export function WizardPhaseIndicator({ currentPhase, completedPhases }: WizardPhaseIndicatorProps) {
    const { t } = useTranslation();
    const { setPhase } = useMedicalTravelWizard();
    const currentIndex = getPhaseIndex(currentPhase);

    return (
        <nav aria-label={t('medicalTravel.wizard.phaseNavigation')} className="w-full">
            <ol className="flex items-center justify-between gap-2" role="list">
                {WIZARD_PHASES.map((phase, index) => {
                    const isCompleted = completedPhases.includes(phase);
                    const isCurrent = phase === currentPhase;
                    const isAccessible = isCompleted || isCurrent;

                    return (
                        <li key={phase} className="flex-1 relative">
                            <button
                                onClick={() => isAccessible && setPhase(phase)}
                                disabled={!isAccessible}
                                className="w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)] focus-visible:ring-offset-2 rounded-xl"
                                aria-current={isCurrent ? 'step' : undefined}
                                aria-label={`${t(`medicalTravel.phases.${phase}.title`)} — ${
                                    isCompleted
                                        ? t('medicalTravel.wizard.completed')
                                        : isCurrent
                                          ? t('medicalTravel.wizard.current')
                                          : t('medicalTravel.wizard.upcoming')
                                }`}
                            >
                                <div
                                    className={`
                                        relative flex flex-col items-center gap-2 px-3 py-4 rounded-xl
                                        transition-all duration-300
                                        ${isCurrent ? 'bg-white/30 dark:bg-white/10 backdrop-blur-sm shadow-lg' : ''}
                                        ${isAccessible ? 'cursor-pointer' : 'cursor-default opacity-40'}
                                    `}
                                >
                                    {/* Step circle */}
                                    <motion.div
                                        className={`
                                            relative w-10 h-10 rounded-full flex items-center justify-center
                                            border-2 transition-colors duration-300
                                            ${
                                                isCompleted
                                                    ? 'bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)] to-[var(--beige-rich-hex,#c9a97e)] border-transparent text-white'
                                                    : isCurrent
                                                      ? 'border-[var(--beige-richest-hex,#cea277)] bg-white/40 dark:bg-white/10'
                                                      : 'border-foreground/15 bg-white/20 dark:bg-white/5'
                                            }
                                        `}
                                        animate={
                                            isCurrent
                                                ? {
                                                      boxShadow: [
                                                          '0 0 0 0 rgba(206,162,119,0.2)',
                                                          '0 0 0 8px rgba(206,162,119,0)',
                                                      ],
                                                  }
                                                : {}
                                        }
                                        transition={
                                            isCurrent
                                                ? { duration: 2, repeat: Infinity, ease: 'easeOut' }
                                                : {}
                                        }
                                    >
                                        {isCompleted ? (
                                            <Check className="w-5 h-5" strokeWidth={2.5} />
                                        ) : (
                                            <span
                                                className="text-base"
                                                role="img"
                                                aria-hidden="true"
                                            >
                                                {PHASE_ICONS[phase]}
                                            </span>
                                        )}
                                    </motion.div>

                                    {/* Label */}
                                    <span
                                        className={`
                                            text-[10px] sm:text-xs font-medium tracking-wider uppercase text-center leading-tight
                                            ${isCurrent ? 'text-foreground' : 'text-foreground/50'}
                                        `}
                                    >
                                        {t(`medicalTravel.phases.${phase}.short`)}
                                    </span>
                                </div>
                            </button>

                            {/* Connector line */}
                            {index < WIZARD_PHASES.length - 1 && (
                                <div
                                    className="hidden sm:block absolute top-7 -right-1 w-2 h-0.5"
                                    aria-hidden="true"
                                >
                                    <div
                                        className={`
                                            h-full rounded-full transition-colors duration-300
                                            ${index < currentIndex ? 'bg-[var(--beige-richest-hex,#cea277)]' : 'bg-foreground/10'}
                                        `}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ol>

            {/* Progress bar */}
            <div className="mt-4 h-1 rounded-full bg-foreground/5 overflow-hidden">
                <motion.div
                    className="h-full rounded-full"
                    style={{
                        background:
                            'linear-gradient(90deg, var(--beige-richest-hex, #cea277) 0%, var(--beige-cashmere-hex, #f0e8ef) 100%)',
                    }}
                    initial={{ width: '0%' }}
                    animate={{
                        width: `${((currentIndex + (completedPhases.includes(currentPhase) ? 1 : 0.5)) / WIZARD_PHASES.length) * 100}%`,
                    }}
                    transition={{ duration: 0.6, ease: MOTION_EASING.standard }}
                />
            </div>
        </nav>
    );
}
