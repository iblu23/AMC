import AdminOperationProgressPanel from './AdminOperationProgressPanel';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

interface MedicalUploadProgressProps {
    progress: number;
    status: UploadStatus;
    title?: string;
    currentItemLabel?: string | null;
    totalItems?: number;
    successMessage?: string;
    errorMessage?: string;
    className?: string;
}

export default function MedicalUploadProgress({
    progress,
    status,
    title = 'Postęp przesyłania',
    currentItemLabel,
    totalItems = 1,
    successMessage = 'Przesyłanie zakończyło się pomyślnie.',
    errorMessage = 'Przesyłanie zakończyło się błędem.',
    className = '',
}: MedicalUploadProgressProps) {
    if (status === 'idle') return null;

    const roundedProgress = Math.min(100, Math.max(0, Math.round(progress)));
    const running = status === 'uploading';
    const completedItems = status === 'success' ? totalItems : 0;
    const remainingItems = status === 'success' ? 0 : totalItems;

    return (
        <AdminOperationProgressPanel
            title={title}
            description={
                status === 'uploading'
                    ? 'Przesyłanie trwa. Pasek postępu aktualizuje się na podstawie bieżącego uploadu.'
                    : status === 'success'
                      ? successMessage
                      : errorMessage
            }
            status={running ? 'running' : status}
            percentage={roundedProgress}
            currentItemLabel={currentItemLabel}
            currentItemPrefix="Aktualnie wysyłane:"
            stats={[
                { label: 'Ukończone', value: completedItems, tone: 'success' },
                { label: 'W toku', value: running ? 1 : 0, tone: 'info' },
                { label: 'Pozostałe', value: remainingItems, tone: 'neutral' },
                {
                    label: 'Postęp',
                    value: `${roundedProgress}%`,
                    tone: status === 'error' ? 'danger' : 'neutral',
                },
            ]}
            issues={
                status === 'error'
                    ? [
                          {
                              id: 'medical-upload-error',
                              label: currentItemLabel ?? title,
                              message: errorMessage,
                          },
                      ]
                    : []
            }
            className={className}
        />
    );
}
