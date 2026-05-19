import { useState, useCallback, useEffect } from 'react';
import {
    CheckCircle,
    XCircle,
    User,
    Stethoscope,
    MapPin,
    Play,
    Trash2,
    AlertCircle,
    Loader2,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';
import type {
    ManualSelectionRow,
    SelectionStatus,
} from '@/server/services/localSeoManualSelectionService';

interface ManualSelectionPanelProps {
    onSaveStatus: (status: { type: 'success' | 'error'; message: string } | null) => void;
}

interface SelectionCounts {
    pending: number;
    confirmed: number;
    generating: number;
    completed: number;
    failed: number;
    cancelled: number;
    readyToGenerate: number;
}

export default function ManualSelectionPanel({ onSaveStatus }: ManualSelectionPanelProps) {
    const [selections, setSelections] = useState<ManualSelectionRow[]>([]);
    const [counts, setCounts] = useState<SelectionCounts | null>(null);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [confirmingId, setConfirmingId] = useState<number | null>(null);
    const [schemaReady, setSchemaReady] = useState(true);

    // Fetch selections and counts
    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [selectionsRes, countsRes] = await Promise.all([
                fetch('/api/local-seo/selections'),
                fetch('/api/local-seo/selections/counts'),
            ]);

            const selectionsData = await selectionsRes.json();
            const countsData = await countsRes.json();

            if (selectionsData.success) {
                setSelections(selectionsData.data);
            } else if (selectionsData.code === 'SCHEMA_NOT_READY') {
                setSchemaReady(false);
            }

            if (countsData.success) {
                setCounts(countsData.data);
            }
        } catch {
            onSaveStatus({
                type: 'error',
                message: 'Failed to load manual selections',
            });
        } finally {
            setLoading(false);
        }
    }, [onSaveStatus]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    // Confirm a parameter
    const handleConfirm = async (
        selectionId: number,
        parameter: 'doctor' | 'procedure' | 'location',
        confirmed: boolean
    ) => {
        setConfirmingId(selectionId);
        try {
            const res = await fetch(`/api/local-seo/selections/${selectionId}/confirm`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ parameter, confirmed }),
            });

            const data = await res.json();

            if (data.success) {
                onSaveStatus({ type: 'success', message: data.message });
                // Update local state
                setSelections(prev =>
                    prev.map(s => (s.id === selectionId ? { ...s, ...data.data } : s))
                );
                // Refresh counts
                void loadData();
            } else {
                onSaveStatus({ type: 'error', message: data.error || 'Failed to confirm' });
            }
        } catch {
            onSaveStatus({ type: 'error', message: 'Network error' });
        } finally {
            setConfirmingId(null);
        }
    };

    // Execute gated generation
    const handleGenerate = async () => {
        if (!counts?.readyToGenerate) {
            onSaveStatus({
                type: 'error',
                message: 'No selections ready for generation. Confirm all three parameters (doctor, procedure, location) first.',
            });
            return;
        }

        setGenerating(true);
        try {
            const res = await fetch('/api/local-seo/selections/generate', {
                method: 'POST',
            });

            const data = await res.json();

            if (data.success) {
                onSaveStatus({ type: 'success', message: data.message });
                void loadData();
            } else {
                onSaveStatus({ type: 'error', message: data.error || 'Generation failed' });
            }
        } catch {
            onSaveStatus({ type: 'error', message: 'Network error during generation' });
        } finally {
            setGenerating(false);
        }
    };

    // Cancel/delete selection
    const handleCancel = async (selectionId: number) => {
        if (!confirm('Cancel this selection?')) return;

        try {
            const res = await fetch(`/api/local-seo/selections/${selectionId}`, {
                method: 'DELETE',
            });

            const data = await res.json();

            if (data.success) {
                onSaveStatus({ type: 'success', message: data.message });
                void loadData();
            } else {
                onSaveStatus({ type: 'error', message: data.error || 'Failed to cancel' });
            }
        } catch {
            onSaveStatus({ type: 'error', message: 'Network error' });
        }
    };

    // Check if all parameters are confirmed
    const isAllConfirmed = (selection: ManualSelectionRow) => {
        return (
            selection.doctorConfirmed === 1 &&
            selection.procedureConfirmed === 1 &&
            selection.locationConfirmed === 1
        );
    };

    // Get status color
    const getStatusColor = (status: SelectionStatus) => {
        switch (status) {
            case 'completed':
                return 'bg-emerald-100 text-emerald-700';
            case 'confirmed':
                return 'bg-blue-100 text-blue-700';
            case 'generating':
                return 'bg-amber-100 text-amber-700';
            case 'failed':
                return 'bg-red-100 text-red-700';
            case 'cancelled':
                return 'bg-gray-100 text-gray-600';
            default:
                return 'bg-gray-100 text-gray-600';
        }
    };

    if (!schemaReady) {
        return (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                        <h4 className="font-medium text-amber-800">Manual Selection Queue Not Ready</h4>
                        <p className="text-sm text-amber-700 mt-1">
                            The manual selection queue database table has not been created yet.
                            Please run the database migrations to enable this feature.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header with counts and actions */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h3 className="text-lg font-semibold text-[#2D202C]">Manual Selection Queue</h3>
                    <p className="text-sm text-[#8FA0B4]">
                        Select doctor, procedure, and location combinations for gated generation
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {counts && (
                        <div className="flex items-center gap-2 text-sm">
                            {counts.readyToGenerate > 0 && (
                                <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
                                    {counts.readyToGenerate} ready
                                </span>
                            )}
                            <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                                {counts.pending} pending
                            </span>
                            <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                                {counts.completed} done
                            </span>
                        </div>
                    )}
                    <button
                        onClick={handleGenerate}
                        disabled={generating || !counts?.readyToGenerate}
                        className="px-4 py-2 rounded-full bg-[#2D202C] text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 hover:bg-[#2D202C]/90 transition-colors"
                    >
                        {generating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Play className="w-4 h-4" />
                        )}
                        {generating ? 'Generating...' : 'Generate Confirmed'}
                    </button>
                </div>
            </div>

            {/* Gating explanation */}
            <div className="rounded-xl border border-[#E8E3E1] bg-white/60 p-4">
                <h4 className="font-medium text-[#2D202C] mb-2">Gated Generation Workflow</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-medium">
                            1
                        </div>
                        <span className="text-[#5A6A7E]">Select doctor, procedure, and location</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-medium">
                            2
                        </div>
                        <span className="text-[#5A6A7E]">Confirm all three parameters individually</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-medium">
                            3
                        </div>
                        <span className="text-[#5A6A7E]">System generates pages only when all confirmed</span>
                    </div>
                </div>
            </div>

            {/* Selections list */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-[#8FA0B4]" />
                </div>
            ) : selections.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-[#E8E3E1] rounded-xl">
                    <p className="text-[#8FA0B4]">No manual selections yet</p>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        Use the &quot;Generate all local SEO pages&quot; button above to auto-create selections,
                        or create them individually via the content management pages.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {selections.map(selection => {
                        const allConfirmed = isAllConfirmed(selection);
                        const isExpanded = expandedId === selection.id;

                        return (
                            <div
                                key={selection.id}
                                className={`rounded-xl border transition-colors ${
                                    allConfirmed && selection.status === 'pending'
                                        ? 'border-blue-200 bg-blue-50/50'
                                        : 'border-[#E8E3E1] bg-white'
                                }`}
                            >
                                {/* Header row */}
                                <div
                                    className="p-4 flex items-center gap-3 cursor-pointer"
                                    onClick={() => setExpandedId(isExpanded ? null : selection.id)}
                                >
                                    {/* Status indicator */}
                                    <span
                                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                                            selection.status
                                        )}`}
                                    >
                                        {selection.status}
                                    </span>

                                    {/* Type badge */}
                                    <span className="text-xs text-[#8FA0B4] uppercase tracking-wide">
                                        {selection.selectionType === 'doctor_procedure_location'
                                            ? 'Doctor + Procedure + Location'
                                            : 'Content + Location'}
                                    </span>

                                    {/* Names summary */}
                                    <div className="flex-1 min-w-0">
                                        <span className="text-sm font-medium text-[#2D202C] truncate block">
                                            {selection.staffName && selection.procedureName
                                                ? `${selection.staffName} + ${selection.procedureName}`
                                                : selection.entityName || 'Content'}
                                            {' '}
                                            + {selection.locationName}
                                        </span>
                                    </div>

                                    {/* Confirmation indicators (mini) */}
                                    <div className="flex items-center gap-1">
                                        {selection.doctorConfirmed === 1 && (
                                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                                        )}
                                        {selection.procedureConfirmed === 1 && (
                                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                                        )}
                                        {selection.locationConfirmed === 1 && (
                                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                                        )}
                                    </div>

                                    {/* Expand icon */}
                                    {isExpanded ? (
                                        <ChevronUp className="w-4 h-4 text-[#8FA0B4]" />
                                    ) : (
                                        <ChevronDown className="w-4 h-4 text-[#8FA0B4]" />
                                    )}
                                </div>

                                {/* Expanded details */}
                                {isExpanded && (
                                    <div className="px-4 pb-4 border-t border-[#E8E3E1]">
                                        <div className="pt-4 space-y-4">
                                            {/* Confirmation toggles */}
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                {/* Doctor confirmation */}
                                                {selection.staffId && (
                                                    <div
                                                        className={`p-3 rounded-lg border ${
                                                            selection.doctorConfirmed
                                                                ? 'border-emerald-200 bg-emerald-50'
                                                                : 'border-gray-200 bg-gray-50'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <User className="w-4 h-4 text-[#8FA0B4]" />
                                                            <span className="text-sm font-medium text-[#2D202C]">
                                                                Doctor
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-[#5A6A7E] mb-2">
                                                            {selection.staffName}
                                                        </p>
                                                        {selection.status === 'pending' && (
                                                            <button
                                                                onClick={() =>
                                                                    handleConfirm(
                                                                        selection.id,
                                                                        'doctor',
                                                                        selection.doctorConfirmed !== 1
                                                                    )
                                                                }
                                                                disabled={confirmingId === selection.id}
                                                                className={`text-xs px-2 py-1 rounded-full inline-flex items-center gap-1 ${
                                                                    selection.doctorConfirmed
                                                                        ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                                }`}
                                                            >
                                                                {confirmingId === selection.id ? (
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                ) : selection.doctorConfirmed ? (
                                                                    <>
                                                                        <XCircle className="w-3 h-3" /> Unconfirm
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <CheckCircle className="w-3 h-3" /> Confirm
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Procedure confirmation */}
                                                {selection.procedureId && (
                                                    <div
                                                        className={`p-3 rounded-lg border ${
                                                            selection.procedureConfirmed
                                                                ? 'border-emerald-200 bg-emerald-50'
                                                                : 'border-gray-200 bg-gray-50'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <Stethoscope className="w-4 h-4 text-[#8FA0B4]" />
                                                            <span className="text-sm font-medium text-[#2D202C]">
                                                                Procedure
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-[#5A6A7E] mb-2">
                                                            {selection.procedureName}
                                                        </p>
                                                        {selection.status === 'pending' && (
                                                            <button
                                                                onClick={() =>
                                                                    handleConfirm(
                                                                        selection.id,
                                                                        'procedure',
                                                                        selection.procedureConfirmed !== 1
                                                                    )
                                                                }
                                                                disabled={confirmingId === selection.id}
                                                                className={`text-xs px-2 py-1 rounded-full inline-flex items-center gap-1 ${
                                                                    selection.procedureConfirmed
                                                                        ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                                }`}
                                                            >
                                                                {confirmingId === selection.id ? (
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                ) : selection.procedureConfirmed ? (
                                                                    <>
                                                                        <XCircle className="w-3 h-3" /> Unconfirm
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <CheckCircle className="w-3 h-3" /> Confirm
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Location confirmation */}
                                                <div
                                                    className={`p-3 rounded-lg border ${
                                                        selection.locationConfirmed
                                                            ? 'border-emerald-200 bg-emerald-50'
                                                            : 'border-gray-200 bg-gray-50'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <MapPin className="w-4 h-4 text-[#8FA0B4]" />
                                                        <span className="text-sm font-medium text-[#2D202C]">
                                                            Location
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-[#5A6A7E] mb-2">
                                                        {selection.locationName}
                                                    </p>
                                                    {selection.status === 'pending' && (
                                                        <button
                                                            onClick={() =>
                                                                handleConfirm(
                                                                    selection.id,
                                                                    'location',
                                                                    selection.locationConfirmed !== 1
                                                                )
                                                            }
                                                            disabled={confirmingId === selection.id}
                                                            className={`text-xs px-2 py-1 rounded-full inline-flex items-center gap-1 ${
                                                                selection.locationConfirmed
                                                                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                                    : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                            }`}
                                                        >
                                                            {confirmingId === selection.id ? (
                                                                <Loader2 className="w-3 h-3 animate-spin" />
                                                            ) : selection.locationConfirmed ? (
                                                                <>
                                                                    <XCircle className="w-3 h-3" /> Unconfirm
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <CheckCircle className="w-3 h-3" /> Confirm
                                                                </>
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Ready banner */}
                                            {allConfirmed && selection.status === 'pending' && (
                                                <div className="p-3 rounded-lg bg-blue-100 text-blue-800 text-sm flex items-center gap-2">
                                                    <CheckCircle className="w-4 h-4" />
                                                    <span>All parameters confirmed! Ready for generation.</span>
                                                </div>
                                            )}

                                            {/* Error display */}
                                            {selection.lastError && (
                                                <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                                                    <span className="font-medium">Error: </span>
                                                    {selection.lastError}
                                                </div>
                                            )}

                                            {/* Actions */}
                                            <div className="flex items-center gap-2">
                                                {(selection.status === 'pending' || selection.status === 'confirmed') && (
                                                    <button
                                                        onClick={() => handleCancel(selection.id)}
                                                        className="text-xs px-3 py-1.5 rounded-full bg-red-50 text-red-700 hover:bg-red-100 inline-flex items-center gap-1"
                                                    >
                                                        <Trash2 className="w-3 h-3" /> Cancel Selection
                                                    </button>
                                                )}
                                                {(selection.status === 'cancelled' || selection.status === 'failed') && (
                                                    <button
                                                        onClick={() => handleCancel(selection.id)}
                                                        className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 inline-flex items-center gap-1"
                                                    >
                                                        <Trash2 className="w-3 h-3" /> Delete
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
