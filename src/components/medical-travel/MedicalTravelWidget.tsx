'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MOTION_EASING } from '@/motion/tokens';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { WizardShell } from './WizardShell';
import { TravelDossier } from './TravelDossier';
import { ConciergeChat } from './ConciergeChat';

export function MedicalTravelWidget() {
    const { t } = useTranslation();
    const { completedPhases } = useMedicalTravelWizard();

    const isDossierReady = useMemo(() => completedPhases.length === 5, [completedPhases.length]);

    return (
        <div className="relative min-h-screen">
            {/* Section Header */}
            <section className="relative pt-8 pb-6 overflow-visible bg-transparent">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    {/* Ambient glow */}
                    <div
                        className="absolute -inset-6 rounded-[2.5rem] blur-2xl pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(206, 162, 119, 0.08) 0%, transparent 70%)',
                        }}
                    />

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: MOTION_EASING.standard }}
                    >
                        {/* Tag */}
                        <p className="text-xs tracking-[0.25em] uppercase mb-4">
                            <span className="text-[var(--beige-richest-hex,#cea277)]">
                                {t('medicalTravel.hero.tag')}
                            </span>
                        </p>

                        {/* Title */}
                        <h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-[1.2] text-foreground mb-4">
                            {t('medicalTravel.hero.title')}
                        </h1>

                        {/* Decorative divider */}
                        <div className="flex justify-center mb-4">
                            <div className="h-px w-20 relative overflow-hidden">
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(206, 162, 119, 0.5) 30%, rgba(139, 92, 246, 0.2) 70%, transparent 100%)',
                                    }}
                                />
                            </div>
                        </div>

                        {/* Subtitle */}
                        <p className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed text-foreground/60 mb-2">
                            {t('medicalTravel.hero.subtitle')}
                        </p>
                    </motion.div>
                </div>
            </section>

            {/* Main Content */}
            <section className="relative z-10 px-4 sm:px-6 lg:px-8 pb-20">
                {isDossierReady ? <TravelDossier /> : <WizardShell />}
            </section>

            {/* Concierge Chat */}
            <ConciergeChat />
        </div>
    );
}
