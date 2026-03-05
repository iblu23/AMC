'use client';

import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Calendar, Clock, CalendarDays, Info } from 'lucide-react';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassInput, GlassCard } from '../shared/GlassFormElements';
import type { TemporalPlanningData, FollowUpAppointment } from '@/domains/medical-travel/types';

const DEFAULT_FOLLOW_UPS: FollowUpAppointment[] = [
    {
        dayOffset: 1,
        type: 'check-up',
        estimatedDuration: 30,
        notes: 'Post-operative assessment & dressing check',
    },
    {
        dayOffset: 3,
        type: 'dressing-change',
        estimatedDuration: 45,
        notes: 'Wound evaluation and dressing replacement',
    },
    {
        dayOffset: 7,
        type: 'suture-removal',
        estimatedDuration: 60,
        notes: 'Suture removal and healing assessment',
    },
    {
        dayOffset: 14,
        type: 'imaging',
        estimatedDuration: 90,
        notes: 'Follow-up imaging if indicated',
    },
];

export function TemporalPlanningPhase() {
    const { t } = useTranslation();
    const { temporalPlan, updatePhaseData, errors } = useMedicalTravelWizard();

    const data = temporalPlan as Partial<TemporalPlanningData>;

    const update = useCallback(
        (field: string, value: unknown) => {
            updatePhaseData('temporal-planning', { [field]: value });
        },
        [updatePhaseData]
    );

    const updateDateRange = useCallback(
        (field: 'start' | 'end', value: string) => {
            updatePhaseData('temporal-planning', {
                preferredDateRange: {
                    ...data.preferredDateRange,
                    [field]: value,
                },
            });
        },
        [updatePhaseData, data.preferredDateRange]
    );

    const totalDays = useMemo(() => {
        const preOp = data.preOpDays ?? 1;
        const postOp = data.postOpDays ?? 7;
        return preOp + 1 + postOp;
    }, [data.preOpDays, data.postOpDays]);

    const isValid = useMemo(() => {
        return !!(data.preferredDateRange?.start && data.preferredDateRange?.end);
    }, [data.preferredDateRange]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.temporal-planning.title')}
            subtitle={t('medicalTravel.phases.temporal-planning.subtitle')}
            icon="📅"
            isValid={isValid}
        >
            <div className="space-y-8">
                {/* Date Range Selection */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Calendar className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.temporal-planning.preferredDates')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <GlassInput
                            label={t('medicalTravel.fields.arrivalDate')}
                            id="date-start"
                            type="date"
                            value={data.preferredDateRange?.start ?? ''}
                            onChange={(v) => updateDateRange('start', v)}
                            required
                            error={errors['preferredDateRange.start']}
                        />
                        <GlassInput
                            label={t('medicalTravel.fields.departureDate')}
                            id="date-end"
                            type="date"
                            value={data.preferredDateRange?.end ?? ''}
                            onChange={(v) => updateDateRange('end', v)}
                            required
                            error={errors['preferredDateRange.end']}
                        />
                    </div>
                </section>

                {/* Pre/Post-Op Duration */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Clock className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.temporal-planning.stayDuration')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <GlassInput
                            label={t('medicalTravel.fields.preOpDays')}
                            id="pre-op-days"
                            type="number"
                            value={String(data.preOpDays ?? 1)}
                            onChange={(v) => update('preOpDays', parseInt(v, 10) || 0)}
                            helpText={t('medicalTravel.fields.preOpDaysHelp')}
                        />
                        <div className="flex items-center justify-center">
                            <div className="text-center">
                                <p className="text-2xl font-semibold text-foreground">
                                    {totalDays}
                                </p>
                                <p className="text-[10px] uppercase tracking-widest text-foreground/40">
                                    {t('medicalTravel.fields.totalDays')}
                                </p>
                            </div>
                        </div>
                        <GlassInput
                            label={t('medicalTravel.fields.postOpDays')}
                            id="post-op-days"
                            type="number"
                            value={String(data.postOpDays ?? 7)}
                            onChange={(v) => update('postOpDays', parseInt(v, 10) || 0)}
                            helpText={t('medicalTravel.fields.postOpDaysHelp')}
                        />
                    </div>
                </section>

                {/* Follow-Up Schedule */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <CalendarDays className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.temporal-planning.followUpSchedule')}
                        </h3>
                    </div>
                    <div className="space-y-3">
                        {DEFAULT_FOLLOW_UPS.map((fu, index) => (
                            <motion.div
                                key={fu.dayOffset}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <GlassCard>
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-[var(--beige-richest-hex,#cea277)]/8 flex items-center justify-center flex-shrink-0">
                                            <span className="text-sm font-bold text-[var(--beige-richest-hex,#cea277)]">
                                                D+{fu.dayOffset}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-foreground capitalize">
                                                {fu.type.replace('-', ' ')}
                                            </p>
                                            <p className="text-xs text-foreground/50 truncate">
                                                {fu.notes}
                                            </p>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-xs text-foreground/40">
                                                ~{fu.estimatedDuration}{' '}
                                                {t('medicalTravel.labels.min')}
                                            </p>
                                        </div>
                                    </div>
                                </GlassCard>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* Info notice */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200/30 dark:border-blue-800/20">
                    <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-foreground/60 leading-relaxed">
                        {t('medicalTravel.phases.temporal-planning.schedulingNote')}
                    </p>
                </div>
            </div>
        </PhaseLayout>
    );
}
