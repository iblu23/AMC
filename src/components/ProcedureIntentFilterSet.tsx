'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Activity,
    Bone,
    Eye,
    Heart,
    PersonStanding,
    ShieldPlus,
    Sparkles,
    Stethoscope,
    Target,
    Wrench,
} from 'lucide-react';
import {
    DESIRED_RESULT_OPTIONS,
    TREATMENT_AREA_OPTIONS,
    type DesiredResultId,
    type TreatmentAreaId,
} from '@/lib/procedureIntentFilters';

interface ProcedureIntentFilterSetProps {
    selectedTreatmentArea: TreatmentAreaId | null;
    selectedDesiredResult: DesiredResultId | null;
    onTreatmentAreaChange: (value: TreatmentAreaId | null) => void;
    onDesiredResultChange: (value: DesiredResultId | null) => void;
    className?: string;
}

function treatmentAreaIcon(areaId: TreatmentAreaId): ReactNode {
    switch (areaId) {
        case 'face-eyes':
            return <Eye className="h-3.5 w-3.5" />;
        case 'nose':
            return <Target className="h-3.5 w-3.5" />;
        case 'lips':
            return <Sparkles className="h-3.5 w-3.5" />;
        case 'breast':
            return <Heart className="h-3.5 w-3.5" />;
        case 'body':
            return <PersonStanding className="h-3.5 w-3.5" />;
        case 'intimate-health':
            return <ShieldPlus className="h-3.5 w-3.5" />;
        case 'orthopedics':
            return <Bone className="h-3.5 w-3.5" />;
        case 'general-surgery':
            return <Stethoscope className="h-3.5 w-3.5" />;
        default:
            return null;
    }
}

function desiredResultIcon(resultId: DesiredResultId): ReactNode {
    switch (resultId) {
        case 'rejuvenation':
            return <Sparkles className="h-3.5 w-3.5" />;
        case 'enhancement':
            return <Target className="h-3.5 w-3.5" />;
        case 'restoration':
            return <Wrench className="h-3.5 w-3.5" />;
        case 'contouring':
            return <Activity className="h-3.5 w-3.5" />;
        case 'functional-improvement':
            return <Stethoscope className="h-3.5 w-3.5" />;
        default:
            return null;
    }
}

export default function ProcedureIntentFilterSet({
    selectedTreatmentArea,
    selectedDesiredResult,
    onTreatmentAreaChange,
    onDesiredResultChange,
    className = '',
}: ProcedureIntentFilterSetProps) {
    const { t } = useTranslation();

    return (
        <div className={`space-y-4 ${className}`}>
            <div>
                <p
                    className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), var(--font-body), serif' }}
                >
                    {t('pricing.logicFilters.treatmentAreaLabel', 'Treatment Area')}
                </p>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => onTreatmentAreaChange(null)}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 ${selectedTreatmentArea === null ? 'text-[#3F212E]' : 'text-[#775262]'}`}
                        style={{
                            background:
                                selectedTreatmentArea === null
                                    ? 'linear-gradient(135deg,rgba(174,145,157,0.26) 0%,rgba(119,82,98,0.20) 100%)'
                                    : 'rgba(174,145,157,0.10)',
                            border:
                                selectedTreatmentArea === null
                                    ? '1px solid rgba(119,82,98,0.30)'
                                    : '1px solid rgba(119,82,98,0.16)',
                        }}
                    >
                        {t('pricing.logicFilters.allTreatmentAreas', 'All areas')}
                    </button>
                    {TREATMENT_AREA_OPTIONS.map((option) => {
                        const active = selectedTreatmentArea === option.id;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                onClick={() => onTreatmentAreaChange(active ? null : option.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 ${active ? 'text-[#3F212E]' : 'text-[#775262] hover:text-[#5B3B4A]'}`}
                                style={{
                                    background: active
                                        ? 'linear-gradient(135deg,rgba(174,145,157,0.26) 0%,rgba(119,82,98,0.20) 100%)'
                                        : 'rgba(174,145,157,0.10)',
                                    border: active
                                        ? '1px solid rgba(119,82,98,0.30)'
                                        : '1px solid rgba(119,82,98,0.16)',
                                }}
                            >
                                {treatmentAreaIcon(option.id)}
                                <span>{option.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div>
                <p
                    className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), var(--font-body), serif' }}
                >
                    {t('pricing.logicFilters.desiredResultLabel', 'Desired Result')}
                </p>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => onDesiredResultChange(null)}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 ${selectedDesiredResult === null ? 'text-[#3F212E]' : 'text-[#775262]'}`}
                        style={{
                            background:
                                selectedDesiredResult === null
                                    ? 'linear-gradient(135deg,rgba(174,145,157,0.26) 0%,rgba(119,82,98,0.20) 100%)'
                                    : 'rgba(174,145,157,0.10)',
                            border:
                                selectedDesiredResult === null
                                    ? '1px solid rgba(119,82,98,0.30)'
                                    : '1px solid rgba(119,82,98,0.16)',
                        }}
                    >
                        {t('pricing.logicFilters.allDesiredResults', 'All outcomes')}
                    </button>
                    {DESIRED_RESULT_OPTIONS.map((option) => {
                        const active = selectedDesiredResult === option.id;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                onClick={() => onDesiredResultChange(active ? null : option.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 ${active ? 'text-[#3F212E]' : 'text-[#775262] hover:text-[#5B3B4A]'}`}
                                style={{
                                    background: active
                                        ? 'linear-gradient(135deg,rgba(174,145,157,0.26) 0%,rgba(119,82,98,0.20) 100%)'
                                        : 'rgba(174,145,157,0.10)',
                                    border: active
                                        ? '1px solid rgba(119,82,98,0.30)'
                                        : '1px solid rgba(119,82,98,0.16)',
                                }}
                            >
                                {desiredResultIcon(option.id)}
                                <span>{option.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
