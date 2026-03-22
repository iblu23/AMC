import { RotateCcw } from 'lucide-react';
import AdminOperationProgressPanel from './AdminOperationProgressPanel';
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
        <AdminOperationProgressPanel
            title="Postęp przesyłania"
            description={
                isUploading
                    ? 'Batch upload trwa. Pasek aktualizuje się po każdym pliku w czasie rzeczywistym.'
                    : stats.failed > 0
                      ? 'Przesyłanie zakończone częściowo. Nieudane pliki możesz ponowić bez wysyłania poprawnych ponownie.'
                      : 'Wszystkie wybrane pliki zostały przesłane pomyślnie.'
            }
            status={isUploading ? 'running' : stats.failed > 0 ? 'error' : 'success'}
            percentage={stats.percentage}
            currentItemLabel={stats.currentFileName}
            currentItemPrefix="Aktualnie przetwarzany plik:"
            stats={[
                { label: 'Sukces', value: stats.successful, tone: 'success' },
                { label: 'Wysyłane', value: stats.uploading, tone: 'info' },
                { label: 'W kolejce', value: stats.queued, tone: 'neutral' },
                {
                    label: 'Błędy',
                    value: stats.failed,
                    tone: stats.failed > 0 ? 'warning' : 'neutral',
                },
            ]}
            issues={visibleFailedItems.map((item) => ({
                id: item.id,
                label: item.fileName,
                message: item.errorMessage,
            }))}
            hiddenIssueCount={hiddenFailedCount}
            action={
                stats.retryableFailed > 0 && onRetryFailed ? (
                    <button
                        type="button"
                        onClick={() => void onRetryFailed()}
                        disabled={isUploading || retrying}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDE2E8] px-4 py-2 text-sm font-medium text-[#1A2332] transition-colors hover:bg-[#F7F9FB] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RotateCcw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
                        Ponów nieudane ({stats.retryableFailed})
                    </button>
                ) : null
            }
            className={className}
        />
    );
}
