import { Save, Check, AlertCircle, Loader2 } from 'lucide-react';

interface SaveStatusBarProps {
    hasChanges: boolean;
    saving: boolean;
    lastSaved?: Date | null;
    onSave: () => void;
    onDiscard?: () => void;
    successMessage?: string;
    errorMessage?: string;
}

export default function SaveStatusBar({
    hasChanges,
    saving,
    lastSaved,
    onSave,
    onDiscard,
    successMessage,
    errorMessage,
}: SaveStatusBarProps) {
    if (!hasChanges && !successMessage && !errorMessage && !lastSaved) return null;

    return (
        <div className="sticky bottom-0 z-30 -mx-4 lg:-mx-8 px-4 lg:px-8">
            <div
                className={`flex items-center justify-between gap-3 px-5 py-3 rounded-t-xl shadow-lg border-t transition-colors ${
                    errorMessage
                        ? 'bg-red-50 border-red-200'
                        : hasChanges
                          ? 'bg-amber-50 border-amber-200'
                          : successMessage
                            ? 'bg-green-50 border-green-200'
                            : 'bg-gray-50 border-gray-200'
                }`}
            >
                <div className="flex items-center gap-2 text-sm">
                    {errorMessage ? (
                        <>
                            <AlertCircle size={16} className="text-red-500" />
                            <span className="text-red-700">{errorMessage}</span>
                        </>
                    ) : hasChanges ? (
                        <>
                            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                            <span className="text-amber-700">Masz niezapisane zmiany</span>
                        </>
                    ) : successMessage ? (
                        <>
                            <Check size={16} className="text-green-500" />
                            <span className="text-green-700">{successMessage}</span>
                        </>
                    ) : lastSaved ? (
                        <>
                            <Check size={16} className="text-gray-400" />
                            <span className="text-gray-500">
                                Zapisano {lastSaved.toLocaleTimeString('pl-PL')}
                            </span>
                        </>
                    ) : null}
                </div>

                <div className="flex items-center gap-2">
                    {hasChanges && onDiscard && (
                        <button
                            onClick={onDiscard}
                            disabled={saving}
                            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                        >
                            Odrzuć
                        </button>
                    )}
                    {hasChanges && (
                        <button
                            onClick={onSave}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                        >
                            {saving ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Save size={14} />
                            )}
                            {saving ? 'Zapisywanie...' : 'Zapisz zmiany'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
