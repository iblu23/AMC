'use client';

import { MapPin, User, Stethoscope, Link2, FileJson, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import type { WizardState, WizardStep } from '../types';

interface WizardSummaryProps {
    state: WizardState;
    onEdit: (step: WizardStep) => void;
    onCreate: () => void;
    isCreating: boolean;
    error: string | null;
}

export function WizardSummary({ state, onEdit, onCreate, isCreating, error }: WizardSummaryProps) {
    const sections: Array<{
        id: WizardStep;
        icon: typeof MapPin;
        title: string;
        content: string;
        valid: boolean;
    }> = [
        {
            id: 'location',
            icon: MapPin,
            title: 'Location',
            content: state.location
                ? `${state.location.name}, ${state.location.country}`
                : 'Not selected',
            valid: !!state.location,
        },
        {
            id: 'doctor',
            icon: User,
            title: 'Doctor',
            content: state.doctor
                ? `${state.doctor.name} — ${state.doctor.specialization || state.doctor.title}`
                : 'Not selected',
            valid: !!state.doctor,
        },
        {
            id: 'procedure',
            icon: Stethoscope,
            title: 'Procedure',
            content: state.procedure
                ? `${state.procedure.name}${state.procedure.category ? ` (${state.procedure.category})` : ''}`
                : 'Not selected',
            valid: !!state.procedure,
        },
        {
            id: 'schema',
            icon: FileJson,
            title: 'Schema & URL',
            content: state.generatedSlug
                ? `/locations/${state.urlConfig.locationSlug}/${state.generatedSlug}`
                : 'Not configured',
            valid: !!state.generatedSlug,
        },
    ];

    const allValid = sections.every((s) => s.valid);

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div>
                <h3 className="text-lg font-medium text-[#2D202C] mb-2">
                    Review & Create Landing Page
                </h3>
                <p className="text-sm text-[#8FA0B4]">
                    Review your selections before creating the optimized landing page.
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sections.map((section) => (
                    <div
                        key={section.id}
                        className={`p-4 rounded-xl border ${
                            section.valid
                                ? 'border-[#E8E3E1] bg-white'
                                : 'border-red-200 bg-red-50'
                        }`}
                    >
                        <div className="flex items-start gap-3">
                            <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                    section.valid ? 'bg-[#F0E8EF]' : 'bg-red-100'
                                }`}
                            >
                                <section.icon
                                    className={`w-4 h-4 ${
                                        section.valid ? 'text-[#775262]' : 'text-red-600'
                                    }`}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-medium text-[#8FA0B4] uppercase tracking-wide">
                                        {section.title}
                                    </p>
                                    <button
                                        onClick={() => onEdit(section.id)}
                                        className="text-xs text-[#775262] hover:underline"
                                    >
                                        Edit
                                    </button>
                                </div>
                                <p
                                    className={`text-sm mt-1 ${
                                        section.valid ? 'text-[#2D202C]' : 'text-red-700'
                                    }`}
                                >
                                    {section.content}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Schema Preview */}
            {allValid && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#775262]/5 to-[#CEA378]/5 border border-[#775262]/20">
                    <h4 className="text-sm font-medium text-[#2D202C] mb-3 flex items-center gap-2">
                        <FileJson className="w-4 h-4 text-[#775262]" />
                        Generated Schema Structure
                    </h4>
                    <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-[#5A6A7E]">LocalBusiness</span>
                            <span className="text-xs text-[#8FA0B4]">(@id: #business)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            <span className="text-[#5A6A7E]">Organization</span>
                            <span className="text-xs text-[#8FA0B4]">(@id: #organization)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-purple-500" />
                            <span className="text-[#5A6A7E]">Physician</span>
                            <span className="text-xs text-[#8FA0B4]">{state.doctor?.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span className="text-[#5A6A7E]">MedicalProcedure</span>
                            <span className="text-xs text-[#8FA0B4]">{state.procedure?.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-cyan-500" />
                            <span className="text-[#5A6A7E]">BreadcrumbList</span>
                            <span className="text-xs text-[#8FA0B4]">4 items</span>
                        </div>
                        {state.schemaConfig.faq.enabled && (
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-pink-500" />
                                <span className="text-[#5A6A7E]">FAQPage</span>
                                <span className="text-xs text-[#8FA0B4]">
                                    {state.schemaConfig.faq.items.length} questions
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                    <p className="text-sm text-red-700">{error}</p>
                </div>
            )}

            {/* Action */}
            <div className="flex items-center justify-between pt-6 border-t border-[#E8E3E1]">
                <p className="text-sm text-[#8FA0B4]">
                    {allValid
                        ? 'All fields are valid. Ready to create.'
                        : 'Please complete all sections before creating.'}
                </p>
                <button
                    onClick={onCreate}
                    disabled={!allValid || isCreating}
                    className="px-6 py-3 rounded-full bg-gradient-to-r from-[#775262] to-[#5B3B4A] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center gap-2"
                >
                    {isCreating ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Creating...
                        </>
                    ) : (
                        <>
                            <CheckCircle className="w-4 h-4" />
                            Create Landing Page
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}

export default WizardSummary;
