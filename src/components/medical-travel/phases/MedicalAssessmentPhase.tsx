'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stethoscope, FileText, AlertCircle } from 'lucide-react';
import { adminApi, type Procedure, type ProcedureCategory } from '@/services/adminApi';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { PhaseLayout } from '../shared/PhaseLayout';
import { GlassInput, GlassSelect, GlassTextarea, GlassCard } from '../shared/GlassFormElements';
import type { MedicalAssessmentData, ProcedureTaxonomy } from '@/domains/medical-travel/types';

const URGENCY_OPTIONS = [
    { value: 'elective', label: 'Elective' },
    { value: 'semi-urgent', label: 'Semi-Urgent' },
    { value: 'urgent', label: 'Urgent' },
];

const COMPLEXITY_OPTIONS = [
    { value: 'standard', label: 'Standard' },
    { value: 'complex', label: 'Complex' },
    { value: 'highly-complex', label: 'Highly Complex' },
];

const PROCEDURE_CATEGORIES = [
    { value: 'plastic-surgery', label: 'Plastic & Reconstructive Surgery' },
    { value: 'cosmetic-surgery', label: 'Cosmetic Surgery' },
    { value: 'orthopedic', label: 'Orthopedic Surgery' },
    { value: 'cardiac', label: 'Cardiac Surgery' },
    { value: 'ophthalmology', label: 'Ophthalmology' },
    { value: 'dental', label: 'Dental & Maxillofacial' },
    { value: 'bariatric', label: 'Bariatric Surgery' },
    { value: 'oncology', label: 'Oncology' },
    { value: 'neurology', label: 'Neurology & Neurosurgery' },
    { value: 'fertility', label: 'Fertility & IVF' },
];

export function MedicalAssessmentPhase() {
    const { t, i18n } = useTranslation();
    const { medicalAssessment, updatePhaseData, errors } = useMedicalTravelWizard();
    const [categoryOptions, setCategoryOptions] = useState(PROCEDURE_CATEGORIES);
    const [procedures, setProcedures] = useState<Procedure[]>([]);

    const data = medicalAssessment as Partial<MedicalAssessmentData>;
    const procedure = data.primaryProcedure ?? ({} as Partial<ProcedureTaxonomy>);

    const currentLang = useMemo(() => {
        const normalized = i18n.language?.toLowerCase().slice(0, 2) ?? 'en';
        return ['pl', 'en', 'de'].includes(normalized) ? normalized : 'en';
    }, [i18n.language]);

    useEffect(() => {
        let mounted = true;

        const loadProcedures = async () => {
            try {
                const [proceduresRes, categoriesRes] = await Promise.all([
                    adminApi.getProcedures({ activeOnly: true, lang: currentLang }),
                    adminApi.getProcedureCategories(true),
                ]);

                if (!mounted) return;

                const fetchedProcedures = proceduresRes.data ?? [];
                const fetchedCategories = categoriesRes.data ?? [];

                setProcedures(fetchedProcedures);

                const categoryMap = new Map<string, { value: string; label: string }>();

                for (const category of fetchedCategories as ProcedureCategory[]) {
                    if (!category.name?.trim()) continue;
                    categoryMap.set(category.name, {
                        value: category.name,
                        label: category.name,
                    });
                }

                for (const item of fetchedProcedures) {
                    if (!item.category?.trim()) continue;
                    if (!categoryMap.has(item.category)) {
                        categoryMap.set(item.category, {
                            value: item.category,
                            label: item.category,
                        });
                    }
                }

                if (categoryMap.size > 0) {
                    setCategoryOptions(Array.from(categoryMap.values()));
                }
            } catch {
                if (!mounted) return;
                setCategoryOptions(PROCEDURE_CATEGORIES);
                setProcedures([]);
            }
        };

        loadProcedures();

        return () => {
            mounted = false;
        };
    }, [currentLang]);

    const update = useCallback(
        (field: string, value: unknown) => {
            updatePhaseData('medical-assessment', { [field]: value });
        },
        [updatePhaseData]
    );

    const updateProcedure = useCallback(
        (field: keyof ProcedureTaxonomy, value: string) => {
            updatePhaseData('medical-assessment', {
                primaryProcedure: { ...procedure, [field]: value },
            });
        },
        [updatePhaseData, procedure]
    );

    const procedureOptions = useMemo(() => {
        const filtered = procedures.filter((item) => {
            if (!procedure.category) return true;
            return item.category === procedure.category;
        });

        const uniqueNames = new Set<string>();
        const options: Array<{ value: string; label: string }> = [];

        for (const item of filtered) {
            if (!item.name?.trim() || uniqueNames.has(item.name)) continue;
            uniqueNames.add(item.name);
            options.push({
                value: item.name,
                label: item.name,
            });
        }

        return options;
    }, [procedures, procedure.category]);

    const handleCategoryChange = useCallback(
        (value: string) => {
            updatePhaseData('medical-assessment', {
                primaryProcedure: {
                    ...procedure,
                    category: value,
                    name: '',
                },
            });
        },
        [updatePhaseData, procedure]
    );

    const isValid = useMemo(() => {
        return !!(procedure.name && procedure.category && data.urgencyLevel);
    }, [procedure, data.urgencyLevel]);

    return (
        <PhaseLayout
            title={t('medicalTravel.phases.medical-assessment.title')}
            subtitle={t('medicalTravel.phases.medical-assessment.subtitle')}
            icon="🩺"
            showBack={false}
            isValid={isValid}
        >
            <div className="space-y-8">
                {/* Primary Procedure */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <Stethoscope className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.medical-assessment.primaryProcedure')}
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <GlassSelect
                            label={t('medicalTravel.fields.category')}
                            id="procedure-category"
                            value={procedure.category ?? ''}
                            onChange={handleCategoryChange}
                            options={categoryOptions}
                            required
                            placeholder={t('medicalTravel.fields.selectCategory')}
                        />
                        {procedureOptions.length > 0 ? (
                            <GlassSelect
                                label={t('medicalTravel.fields.procedureName')}
                                id="procedure-name-select"
                                value={procedure.name ?? ''}
                                onChange={(v) => updateProcedure('name', v)}
                                options={procedureOptions}
                                required
                                placeholder={t('medicalTravel.fields.procedureNamePlaceholder')}
                                error={errors['primaryProcedure.name']}
                            />
                        ) : (
                            <GlassInput
                                label={t('medicalTravel.fields.procedureName')}
                                id="procedure-name"
                                value={procedure.name ?? ''}
                                onChange={(v) => updateProcedure('name', v)}
                                placeholder={t('medicalTravel.fields.procedureNamePlaceholder')}
                                required
                                error={errors['primaryProcedure.name']}
                            />
                        )}
                        <GlassSelect
                            label={t('medicalTravel.fields.complexity')}
                            id="complexity-level"
                            value={procedure.complexityLevel ?? ''}
                            onChange={(v) => updateProcedure('complexityLevel', v)}
                            options={COMPLEXITY_OPTIONS}
                            placeholder={t('medicalTravel.fields.selectComplexity')}
                        />
                    </div>
                </section>

                {/* Urgency Level */}
                <section>
                    <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80 mb-4">
                        {t('medicalTravel.fields.urgencyLevel')}
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                        {URGENCY_OPTIONS.map((opt) => (
                            <GlassCard
                                key={opt.value}
                                selected={data.urgencyLevel === opt.value}
                                onClick={() => update('urgencyLevel', opt.value)}
                            >
                                <div className="text-center">
                                    <p className="text-sm font-medium text-foreground">
                                        {opt.label}
                                    </p>
                                </div>
                            </GlassCard>
                        ))}
                    </div>
                </section>

                {/* Medical History */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <FileText className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                            {t('medicalTravel.phases.medical-assessment.medicalHistory')}
                        </h3>
                    </div>
                    <GlassTextarea
                        label={t('medicalTravel.fields.medicalHistorySummary')}
                        id="medical-history"
                        value={data.medicalHistory ?? ''}
                        onChange={(v) => update('medicalHistory', v)}
                        placeholder={t('medicalTravel.fields.medicalHistoryPlaceholder')}
                        rows={4}
                        maxLength={2000}
                    />
                    <div className="mt-4">
                        <GlassTextarea
                            label={t('medicalTravel.fields.currentSymptoms')}
                            id="current-symptoms"
                            value={data.currentSymptoms ?? ''}
                            onChange={(v) => update('currentSymptoms', v)}
                            placeholder={t('medicalTravel.fields.currentSymptomsPlaceholder')}
                            rows={3}
                            maxLength={1000}
                        />
                    </div>
                </section>

                {/* Privacy Notice */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--beige-richest-hex,#cea277)]/5 border border-[var(--beige-richest-hex,#cea277)]/10">
                    <AlertCircle className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)] mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-foreground/60 leading-relaxed">
                        {t('medicalTravel.privacy.encryptionNotice')}
                    </p>
                </div>
            </div>
        </PhaseLayout>
    );
}
