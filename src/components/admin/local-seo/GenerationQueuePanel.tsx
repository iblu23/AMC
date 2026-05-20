import { Globe, Sparkles, Trash2, UserCheck, Settings } from 'lucide-react';
import type {
    DoctorProcedureLandingPagesReport,
    LocalSeoAiInsights,
    LocalSeoGenerationReport,
} from '@/services/adminApi';
import { useState } from 'react';
import SeoCombinationWizard from '../seo-combinations/SeoCombinationWizard';
import AuthDebugComponent from '../seo-combinations/AuthDebugComponent';

interface GenerationQueuePanelProps {
    userRole: string | null;
    loading: boolean;
    aiInsightsGenerating: boolean;
    localSeoGenerating: boolean;
    localSeoDeletingAll: boolean;
    localSeoDeletingAllPermanent: boolean;
    localSeoGenerationError: string | null;
    localSeoGenerationReport: LocalSeoGenerationReport | null;
    aiInsights: LocalSeoAiInsights | null;
    aiInsightsGeneratedAt: string | null;
    dplpGenerating: boolean;
    dplpReport: DoctorProcedureLandingPagesReport | null;
    dplpError: string | null;
    onGenerateInsights: () => void;
    onGenerateAllPages: () => void;
    onDeleteAllPages: () => void;
    onPermanentDeleteAllPages: () => void;
    onGenerateDoctorProcedurePages: () => void;
}

export default function GenerationQueuePanel({
    userRole,
    loading,
    aiInsightsGenerating,
    localSeoGenerating,
    localSeoDeletingAll,
    localSeoDeletingAllPermanent,
    localSeoGenerationError,
    localSeoGenerationReport,
    aiInsights,
    aiInsightsGeneratedAt,
    dplpGenerating,
    dplpReport,
    dplpError,
    onGenerateInsights,
    onGenerateAllPages,
    onDeleteAllPages,
    onPermanentDeleteAllPages,
    onGenerateDoctorProcedurePages,
}: GenerationQueuePanelProps) {
    const [isWizardOpen, setIsWizardOpen] = useState(false);
    
    const actionsDisabled =
        loading || localSeoGenerating || localSeoDeletingAll || localSeoDeletingAllPermanent || dplpGenerating;

    return (
        <>
            <div className="flex items-center gap-2">
                <button
                    onClick={onGenerateInsights}
                    disabled={loading || aiInsightsGenerating}
                    className="px-3.5 py-2 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-sm text-[#2D202C] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                >
                    <Sparkles
                        className={`w-4 h-4 text-[#CEA277] ${aiInsightsGenerating ? 'animate-pulse' : ''}`}
                    />
                    {aiInsightsGenerating ? 'Generating…' : 'AI Insights'}
                </button>
                <button
                    onClick={() => setIsWizardOpen(true)}
                    disabled={actionsDisabled}
                    className="px-3.5 py-2 rounded-full border border-[#1D5394]/20 bg-gradient-to-r from-[#1D5394]/5 to-[#1D5394]/10 text-sm text-[#1D5394] inline-flex items-center gap-2 disabled:opacity-60 hover:from-[#1D5394]/10 hover:to-[#1D5394]/20 transition-all"
                >
                    <Settings className="w-4 h-4" />
                    Generate SEO Pages (New)
                </button>
                <button
                    onClick={onGenerateAllPages}
                    disabled={actionsDisabled}
                    title="Legacy: Generate pages using simple location × procedure multiplication"
                    className="px-3.5 py-2 rounded-full border border-gray-200 bg-gray-50 text-sm text-gray-600 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-gray-100 transition-colors"
                >
                    <Globe className={`w-4 h-4 ${localSeoGenerating ? 'animate-spin' : ''}`} />
                    Legacy Generate All
                </button>
                <button
                    onClick={onDeleteAllPages}
                    disabled={actionsDisabled}
                    className="px-3.5 py-2 rounded-full border border-red-200 bg-red-50 text-sm text-red-700 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-red-100 transition-colors"
                >
                    <Trash2 className={`w-4 h-4 ${localSeoDeletingAll ? 'animate-pulse' : ''}`} />
                    {localSeoDeletingAll ? 'Deleting all pages…' : 'Delete all generated pages'}
                </button>
                {userRole === 'superadmin' ? (
                    <button
                        onClick={onPermanentDeleteAllPages}
                        disabled={actionsDisabled}
                        className="px-3.5 py-2 rounded-full border border-red-300 bg-red-100 text-sm text-red-800 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-red-200 transition-colors"
                    >
                        <Trash2
                            className={`w-4 h-4 ${localSeoDeletingAllPermanent ? 'animate-pulse' : ''}`}
                        />
                        {localSeoDeletingAllPermanent
                            ? 'Permanently deleting…'
                            : 'Permanent delete all'}
                    </button>
                ) : null}
                <button
                    onClick={onGenerateDoctorProcedurePages}
                    disabled={actionsDisabled}
                    title="Generate landing pages for every doctor × procedure × location combination"
                    className="px-3.5 py-2 rounded-full border border-purple-200 bg-purple-50 text-sm text-purple-800 inline-flex items-center gap-2 disabled:opacity-60 hover:bg-purple-100 transition-colors"
                >
                    <UserCheck className={`w-4 h-4 ${dplpGenerating ? 'animate-spin' : ''}`} />
                    {dplpGenerating ? 'Generating…' : 'Generate doctor-procedure pages'}
                </button>
            </div>

            {localSeoGenerationError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {localSeoGenerationError}
                </div>
            ) : null}

            {localSeoGenerationReport ? (
                <div className="rounded-xl border border-[#E8E3E1] bg-white/80 px-4 py-3 text-sm text-[#5A6A7E]">
                    <span className="font-medium text-[#2D202C] mr-2">Generation summary:</span>
                    {localSeoGenerationReport.totals.created} new pages,{' '}
                    {localSeoGenerationReport.totals.existing} already existed,{' '}
                    {localSeoGenerationReport.totals.skipped} skipped by gating rules across{' '}
                    {localSeoGenerationReport.targetCities.total} cities.
                </div>
            ) : null}

            {dplpError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <span className="font-medium mr-1">Doctor-procedure pages error:</span>
                    {dplpError}
                </div>
            ) : null}

            {dplpReport ? (
                <div className="rounded-xl border border-purple-100 bg-purple-50/60 px-4 py-3 text-sm text-purple-900">
                    <span className="font-medium mr-2">Doctor-procedure pages:</span>
                    {dplpReport.created} created,{' '}
                    {dplpReport.existing} already existed,{' '}
                    {dplpReport.skipped} skipped across{' '}
                    {dplpReport.locationsProcessed} locations
                    {' '}({dplpReport.tripletsPlanned} combinations planned).
                </div>
            ) : null}

            {aiInsights ? (
                <div className="rounded-xl border border-[#CEA277]/20 bg-gradient-to-br from-[#CEA277]/[0.03] via-white to-white p-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <h4 className="text-sm font-semibold text-[#2D202C]">AI Insights</h4>
                        {aiInsightsGeneratedAt ? (
                            <span className="text-xs text-[#8FA0B4]">{aiInsightsGeneratedAt}</span>
                        ) : null}
                    </div>
                    <p className="text-sm text-[#2D202C]">{aiInsights.summary}</p>
                    {aiInsights.highlights.length > 0 ? (
                        <ul className="mt-2 list-disc list-inside text-sm text-[#5A6A7E] space-y-1">
                            {aiInsights.highlights.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            ) : null}

            {/* SEO Combination Wizard */}
            <SeoCombinationWizard
                isOpen={isWizardOpen}
                onClose={() => setIsWizardOpen(false)}
                onComplete={(report) => {
                    // Handle completion - could refresh data or show success message
                    console.log('SEO generation completed:', report);
                }}
            />
            
            {/* Auth Debug Component - Temporary for debugging */}
            <AuthDebugComponent />
        </>
    );
}
