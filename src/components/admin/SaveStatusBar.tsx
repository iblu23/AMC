import { Save, Check, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface SaveStatusBarProps {
    hasChanges: boolean;
    saving: boolean;
    onSave: () => void;
    onDiscard?: () => void;
    successMessage?: string;
    errorMessage?: string;
}

export default function SaveStatusBar({
    hasChanges,
    saving,
    onSave,
    onDiscard,
    successMessage,
    errorMessage,
}: SaveStatusBarProps) {
    const { t } = useTranslation();

    return (
        <div className="sticky bottom-0 z-30 mt-6 -mx-4 lg:-mx-8 px-4 lg:px-8">
            <div
                className={`flex items-center justify-between gap-3 px-5 py-3 rounded-t-xl border-t ${
                    errorMessage
                        ? 'bg-red-50 border-red-200'
                        : hasChanges
                          ? 'bg-[#FFFBF0] border-[#F0D080]'
                          : successMessage
                            ? 'bg-[#EAF6EF] border-[#A7D9BC]'
                            : 'bg-[#F7F9FB] border-[#E2E6EA]'
                }`}
            >
                <div className="flex items-center gap-2 text-sm">
                    {errorMessage ? (
                        <>
                            <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
                            <span className="text-red-700">{errorMessage}</span>
                        </>
                    ) : hasChanges ? (
                        <>
                            <div className="w-2 h-2 rounded-full bg-[#D4A017] flex-shrink-0" />
                            <span className="text-[#7A5800]">{t('admin.save.unsaved')}</span>
                        </>
                    ) : successMessage ? (
                        <>
                            <Check size={16} className="text-[#0F7A52] flex-shrink-0" />
                            <span className="text-[#0F7A52]">{successMessage}</span>
                        </>
                    ) : (
                        <>
                            <CheckCircle2 size={16} className="text-[#8FA0B4] flex-shrink-0" />
                            <span className="text-[#8FA0B4]">{t('admin.save.saved')}</span>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {hasChanges && onDiscard && (
                        <button
                            onClick={onDiscard}
                            disabled={saving}
                            className="px-3 py-1.5 text-sm text-[#5A6A7E] hover:bg-[#F0F4F8] rounded-lg disabled:opacity-50"
                        >
                            {t('admin.save.discard')}
                        </button>
                    )}
                    {hasChanges && (
                        <button
                            onClick={onSave}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-1.5 text-sm bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50"
                        >
                            {saving ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Save size={14} />
                            )}
                            {saving ? t('admin.save.saving') : t('admin.save.saveChanges')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
