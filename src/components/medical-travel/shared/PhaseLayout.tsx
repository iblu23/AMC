'use client';

import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { MOTION_EASING } from '@/motion/tokens';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import type { ReactNode } from 'react';

interface PhaseLayoutProps {
    children: ReactNode;
    title: string;
    subtitle?: string;
    icon: string;
    showBack?: boolean;
    showNext?: boolean;
    nextLabel?: string;
    onNext?: () => void;
    isValid?: boolean;
}

export function PhaseLayout({
    children,
    title,
    subtitle,
    icon,
    showBack = true,
    showNext = true,
    nextLabel,
    onNext,
    isValid = true,
}: PhaseLayoutProps) {
    const { t } = useTranslation();
    const { nextPhase, prevPhase, currentPhase, isSubmitting } = useMedicalTravelWizard();

    const handleNext = () => {
        if (onNext) {
            onNext();
        } else {
            nextPhase();
        }
    };

    return (
        <div className="w-full">
            {/* Phase Glass Card */}
            <div className="relative rounded-[2rem] overflow-hidden">
                {/* Gradient border */}
                <div className="absolute inset-0 rounded-[2rem] p-px pointer-events-none">
                    <div
                        className="w-full h-full rounded-[2rem]"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)',
                        }}
                    />
                </div>

                {/* Glass background */}
                <div
                    className="relative rounded-[2rem] bg-gradient-to-br from-white/45 via-white/30 to-white/40 dark:from-white/12 dark:via-white/6 dark:to-white/18 backdrop-blur-2xl"
                    style={{
                        boxShadow:
                            '0 25px 50px -12px rgba(0,0,0,0.08), 0 12px 24px -8px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.4)',
                    }}
                >
                    {/* Inner radial highlights */}
                    <div
                        className="absolute inset-0 rounded-[2rem] pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.2) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.06) 0%, transparent 40%)',
                        }}
                    />

                    <div className="relative z-10 p-6 sm:p-8 md:p-10">
                        {/* Phase Header */}
                        <div className="flex items-center gap-4 mb-6">
                            <motion.div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-[var(--beige-richest-hex,#cea277)]/10 to-[var(--beige-cashmere-hex,#f0e8ef)]/20 border border-[var(--beige-richest-hex,#cea277)]/15"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.4, ease: MOTION_EASING.entrance }}
                            >
                                <span className="text-xl" role="img" aria-hidden="true">
                                    {icon}
                                </span>
                            </motion.div>
                            <div>
                                <h2 className="font-script text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                                    {title}
                                </h2>
                                {subtitle && (
                                    <p className="text-sm text-foreground/60 mt-0.5">{subtitle}</p>
                                )}
                            </div>
                        </div>

                        {/* Decorative line */}
                        <div className="mb-8">
                            <div
                                className="h-px w-full"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(206, 162, 119, 0.3) 20%, rgba(139, 92, 246, 0.15) 80%, transparent 100%)',
                                }}
                            />
                        </div>

                        {/* Phase Content */}
                        <div className="min-h-[300px]">{children}</div>

                        {/* Navigation */}
                        <div className="mt-8 pt-6 border-t border-foreground/5">
                            <div className="flex items-center justify-between">
                                {showBack && currentPhase !== 'medical-assessment' ? (
                                    <button
                                        onClick={prevPhase}
                                        className="group flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium tracking-wider uppercase text-foreground/60 hover:text-foreground transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)] focus-visible:ring-offset-2"
                                    >
                                        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                                        {t('medicalTravel.wizard.back')}
                                    </button>
                                ) : (
                                    <div />
                                )}

                                {showNext && (
                                    <motion.button
                                        onClick={handleNext}
                                        disabled={!isValid || isSubmitting}
                                        className={`
                                            group flex items-center gap-2 px-8 py-3 rounded-full text-sm font-medium
                                            tracking-wider uppercase transition-all duration-300
                                            focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)] focus-visible:ring-offset-2
                                            ${
                                                isValid
                                                    ? 'bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-[var(--beige-rich-hex,#c9a97e)] text-white shadow-lg hover:shadow-xl'
                                                    : 'bg-foreground/5 text-foreground/30 cursor-not-allowed'
                                            }
                                        `}
                                        whileHover={isValid ? { scale: 1.02, y: -1 } : {}}
                                        whileTap={isValid ? { scale: 0.98 } : {}}
                                    >
                                        {isSubmitting ? (
                                            <span className="inline-block w-4 h-4 rounded-full bg-white/70 animate-pulse" />
                                        ) : null}
                                        {nextLabel ?? t('medicalTravel.wizard.continue')}
                                        {!isSubmitting && (
                                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                                        )}
                                    </motion.button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
