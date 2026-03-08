import { AlertCircle, CheckCircle2, Clock3, Loader2, RotateCcw } from 'lucide-react';
import type { BatchUploadItem, BatchUploadStats } from './useBatchUpload';

interface BatchUploadProgressPanelProps {
    items: BatchUploadItem<unknown>[];
    stats: BatchUploadStats;
    isUploading: boolean;
    onRetryFailed?: () => Promise<void> | void;
    retrying?: boolean;
    className?: string;
}

export default function BatchUploadProgressPanel({
    items,
    stats,
    isUploading,
    onRetryFailed,
    retrying = false,
    className = '',
}: BatchUploadProgressPanelProps) {
    if (items.length === 0) {
        return null;
    }

    const failedItems = items.filter((item) => item.status === 'error');
    const visibleFailedItems = failedItems.slice(0, 6);
    const hiddenFailedCount = Math.max(0, failedItems.length - visibleFailedItems.length);

    return (
        <div
            className={`rounded-2xl border border-[#DDE2E8] bg-white/95 p-5 shadow-[0_10px_30px_rgba(29,83,148,0.08)] ${className}`}
        >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#1A2332]">
                        {isUploading ? (
                            <Loader2 className="h-5 w-5 animate-spin text-[#1D5394]" />
                        ) : stats.failed > 0 ? (
                            <AlertCircle className="h-5 w-5 text-amber-600" />
                        ) : (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        )}
                        <h3 className="text-base font-semibold">Postęp przesyłania</h3>
                    </div>
                    <p className="text-sm text-[#5A6A7E]">
                        {isUploading
                            ? 'Batch upload trwa. Pasek aktualizuje się po każdym pliku w czasie rzeczywistym.'
                            : stats.failed > 0
                              ? 'Przesyłanie zakończone częściowo. Nieudane pliki możesz ponowić bez wysyłania poprawnych ponownie.'
                              : 'Wszystkie wybrane pliki zostały przesłane pomyślnie.'}
                    </p>
                    {stats.currentFileName && (
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1FB] px-3 py-1 text-sm text-[#1D5394]">
                            <Clock3 className="h-4 w-4" />
                            Aktualnie przetwarzany plik: {stats.currentFileName}
                        </div>
                    )}
                </div>

                {stats.retryableFailed > 0 && onRetryFailed && (
                    <button
                        type="button"
                        onClick={() => void onRetryFailed()}
                        disabled={isUploading || retrying}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDE2E8] px-4 py-2 text-sm font-medium text-[#1A2332] transition-colors hover:bg-[#F7F9FB] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RotateCcw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
                        Ponów nieudane ({stats.retryableFailed})
                    </button>
                )}
            </div>

            <div className="mt-4">
                <div className="mb-2 flex items-center justify-between text-sm text-[#5A6A7E]">
                    <span>Łączny postęp</span>
                    <span className="font-semibold text-[#1A2332]">{stats.percentage}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[#E8ECF0]">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1D5394] via-[#3C78B9] to-[#69A3E4] transition-all duration-200"
                        style={{ width: `${stats.percentage}%` }}
                    />
                </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                        Sukces
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-emerald-800">
                        {stats.successful}
                    </div>
                </div>
                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
                        Wysyłane
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-blue-800">
                        {stats.uploading}
                    </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                        W kolejce
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-slate-800">{stats.queued}</div>
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                        Błędy
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-amber-800">{stats.failed}</div>
                </div>
            </div>

            {failedItems.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-800">
                        <AlertCircle className="h-4 w-4" />
                        Nieudane pliki
                    </div>
                    <ul className="space-y-2 text-sm text-amber-900">
                        {visibleFailedItems.map((item) => (
                            <li
                                key={item.id}
                                className="flex flex-col rounded-lg border border-amber-100 bg-white/70 px-3 py-2"
                            >
                                <span className="font-medium">{item.fileName}</span>
                                <span className="text-xs text-amber-700">{item.errorMessage}</span>
                            </li>
                        ))}
                    </ul>
                    {hiddenFailedCount > 0 && (
                        <p className="mt-3 text-xs text-amber-700">
                            +{hiddenFailedCount} kolejnych plików z błędem
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
