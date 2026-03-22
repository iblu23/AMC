import { X } from 'lucide-react';
import AdminOperationProgressPanel from './AdminOperationProgressPanel';

type AdminStatusType = 'success' | 'error';

interface AdminStatusPanelProps {
    status: AdminStatusType;
    message: string;
    title?: string;
    onDismiss?: () => void;
    className?: string;
}

export default function AdminStatusPanel({
    status,
    message,
    title,
    onDismiss,
    className = '',
}: AdminStatusPanelProps) {
    return (
        <AdminOperationProgressPanel
            title={title ?? (status === 'success' ? 'Operacja zakończona' : 'Wystąpił problem')}
            description={message}
            status={status}
            percentage={100}
            stats={[
                {
                    label: 'Status',
                    value: status === 'success' ? 'OK' : 'Błąd',
                    tone: status === 'success' ? 'success' : 'danger',
                },
            ]}
            action={
                onDismiss ? (
                    <button
                        type="button"
                        onClick={onDismiss}
                        className="inline-flex items-center justify-center rounded-lg border border-[#DDE2E8] p-2 text-[#5A6A7E] transition-colors hover:bg-[#F7F9FB]"
                        aria-label="Zamknij komunikat"
                    >
                        <X className="h-4 w-4" />
                    </button>
                ) : null
            }
            className={className}
        />
    );
}
