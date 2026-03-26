import { logger } from '@/lib/client-logger';
import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type FounderPhoto } from '../../services/adminApi';
import {
    DndContext,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Upload,
    Trash2,
    GripVertical,
    Star,
    User,
    ChevronDown,
    ChevronUp,
    Edit3,
    X,
    Check,
    CheckSquare,
    Square,
    XCircle,
} from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import BatchUploadProgressPanel from './BatchUploadProgressPanel';
import AdminOperationProgressPanel from './AdminOperationProgressPanel';
import AdminStatusPanel from './AdminStatusPanel';
import { MAX_BATCH_UPLOAD_FILES, useBatchUpload } from './useBatchUpload';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_UPLOAD_MB = 25;

type DeleteOperationState = {
    status: 'idle' | 'running' | 'success' | 'error';
    percentage: number;
    total: number;
    deleted: number;
    failed: number;
    currentLabel: string | null;
    errorMessage?: string;
};

interface StaffOption {
    id: number;
    name: string;
    title: string;
}

function getPhotoUrl(url: string): string {
    return resolveMediaUrl(url);
}

interface SortableFounderTileProps {
    photo: FounderPhoto;
    index: number;
    selectMode: boolean;
    isSelected: boolean;
    onDelete: (id: number) => void;
    onEdit: (photo: FounderPhoto) => void;
    onToggleSelect: (id: number) => void;
    onPreview: (photo: FounderPhoto) => void;
    disableActions: boolean;
}

function SortableFounderTile({
    photo,
    index,
    selectMode,
    isSelected,
    onDelete,
    onEdit,
    onToggleSelect,
    onPreview,
    disableActions,
}: SortableFounderTileProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: photo.id,
        disabled: selectMode,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    const displayName = photo.display_name || photo.staff_name || 'Nieprzypisany';
    const displayTitle = photo.display_title || photo.staff_title || '';

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`group relative rounded-lg overflow-hidden bg-[#F0F4F8] border-2 cursor-pointer transition-all ${
                selectMode && isSelected ? 'border-red-500 ring-2 ring-red-300' : 'border-[#DDE2E8]'
            } ${isDragging ? 'opacity-60 ring-2 ring-[#1D5394]' : ''}`}
            onClick={selectMode ? () => onToggleSelect(photo.id) : () => onPreview(photo)}
        >
            <div className="aspect-[3/4] relative">
                <Image
                    src={getPhotoUrl(photo.url)}
                    alt={photo.alt_text || displayName}
                    className={`w-full h-full object-cover transition-opacity ${selectMode && isSelected ? 'opacity-70' : ''}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 20vw"
                    unoptimized
                />

                {selectMode && (
                    <div className="absolute top-2 right-2 z-10">
                        {isSelected ? (
                            <CheckSquare size={22} className="text-red-600 drop-shadow-md" />
                        ) : (
                            <Square size={22} className="text-white drop-shadow-md" />
                        )}
                    </div>
                )}

                {!selectMode && photo.is_featured === 1 && (
                    <div className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Star size={10} fill="currentColor" />
                        Wyróżniony
                    </div>
                )}

                {!selectMode && photo.is_active === 0 && (
                    <div className="absolute top-2 right-2 bg-gray-500 text-white text-[10px] px-1.5 py-0.5 rounded">
                        Ukryty
                    </div>
                )}

                {!selectMode && (
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(photo);
                            }}
                            disabled={disableActions}
                            className="p-1.5 bg-white/90 text-[#1A2332] rounded-md hover:bg-white transition-colors"
                            title="Edytuj"
                        >
                            <Edit3 size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(photo.id);
                            }}
                            disabled={disableActions}
                            className="p-1.5 bg-red-500/90 text-white rounded-md hover:bg-red-600 transition-colors"
                            title="Usuń"
                        >
                            <Trash2 size={14} />
                        </button>
                        <button
                            type="button"
                            {...attributes}
                            {...listeners}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 bg-white/90 rounded-md hover:bg-white transition-colors"
                            title="Przeciągnij, aby zmienić kolejność"
                            aria-label="Przeciągnij, aby zmienić kolejność"
                        >
                            <GripVertical size={14} />
                        </button>
                    </div>
                )}

                <div className="absolute top-1 left-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded">
                    {index + 1}
                </div>
            </div>

            <div className="p-2 bg-white">
                <p className="text-sm font-medium text-[#1A2332] truncate">{displayName}</p>
                {displayTitle && <p className="text-xs text-[#5A6A7E] truncate">{displayTitle}</p>}
            </div>
        </div>
    );
}

interface EditModalProps {
    photo: FounderPhoto;
    staffOptions: StaffOption[];
    onSave: (id: number, data: Record<string, unknown>) => Promise<void>;
    onClose: () => void;
}

function EditModal({ photo, staffOptions, onSave, onClose }: EditModalProps) {
    const [staffId, setStaffId] = useState<number | null>(photo.staff_id);
    const [displayName, setDisplayName] = useState(photo.display_name ?? '');
    const [displayTitle, setDisplayTitle] = useState(photo.display_title ?? '');
    const [altText, setAltText] = useState(photo.alt_text ?? '');
    const [caption, setCaption] = useState(photo.caption ?? '');
    const [isFeatured, setIsFeatured] = useState(photo.is_featured === 1);
    const [isActive, setIsActive] = useState(photo.is_active === 1);
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await onSave(photo.id, {
                staff_id: staffId,
                display_name: displayName || null,
                display_title: displayTitle || null,
                alt_text: altText || null,
                caption: caption || null,
                is_featured: isFeatured ? 1 : 0,
                is_active: isActive ? 1 : 0,
            });
            onClose();
        } catch {
            // Error handled by parent
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="text-lg font-semibold text-[#1A2332]">
                        Edytuj zdjęcie założyciela
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 hover:bg-gray-100 rounded"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <div className="flex gap-4">
                        <div className="w-32 h-40 relative rounded-lg overflow-hidden flex-shrink-0">
                            <Image
                                src={getPhotoUrl(photo.url)}
                                alt={photo.alt_text || 'Zdjęcie założyciela'}
                                fill
                                className="object-cover"
                                unoptimized
                            />
                        </div>
                        <div className="flex-1 space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Powiązany członek zespołu
                                </label>
                                <select
                                    value={staffId ?? ''}
                                    onChange={(e) =>
                                        setStaffId(
                                            e.target.value ? parseInt(e.target.value, 10) : null
                                        )
                                    }
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="">— Brak —</option>
                                    {staffOptions.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.title})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Wyświetlana nazwa (nadpisanie)
                                </label>
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    placeholder="Domyślnie: imię z profilu"
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Wyświetlany tytuł (nadpisanie)
                        </label>
                        <input
                            type="text"
                            value={displayTitle}
                            onChange={(e) => setDisplayTitle(e.target.value)}
                            placeholder="Domyślnie: stanowisko z profilu"
                            className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Tekst alternatywny (alt)
                        </label>
                        <input
                            type="text"
                            value={altText}
                            onChange={(e) => setAltText(e.target.value)}
                            placeholder="Opis zdjęcia dla czytników ekranu"
                            className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                            Podpis
                        </label>
                        <input
                            type="text"
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Opcjonalny podpis pod zdjęciem"
                            className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>

                    <div className="flex gap-6">
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isFeatured}
                                onChange={(e) => setIsFeatured(e.target.checked)}
                                className="rounded border-[#DDE2E8]"
                            />
                            <Star size={14} className="text-amber-500" />
                            Wyróżniony
                        </label>
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="rounded border-[#DDE2E8]"
                            />
                            <Check size={14} className="text-emerald-500" />
                            Aktywny
                        </label>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm text-[#5A6A7E] border border-[#DDE2E8] rounded-lg hover:bg-gray-50"
                        >
                            Anuluj
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-4 py-2 text-sm bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50"
                        >
                            {saving ? 'Zapisywanie...' : 'Zapisz'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function FounderPhotosManager() {
    const [photos, setPhotos] = useState<FounderPhoto[]>([]);
    const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(true);
    const [reordering, setReordering] = useState(false);
    const [editingPhoto, setEditingPhoto] = useState<FounderPhoto | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [retryingFailed, setRetryingFailed] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
        null
    );
    const [selectMode, setSelectMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [deleteOperation, setDeleteOperation] = useState<DeleteOperationState>({
        status: 'idle',
        percentage: 0,
        total: 0,
        deleted: 0,
        failed: 0,
        currentLabel: null,
    });
    const [previewPhoto, setPreviewPhoto] = useState<FounderPhoto | null>(null);

    // Upload form state
    const [uploadStaffId, setUploadStaffId] = useState<number | null>(null);
    const [uploadDisplayName, setUploadDisplayName] = useState('');
    const [uploadDisplayTitle, setUploadDisplayTitle] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const deleteProgressResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

    const getErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof Error) {
            const message = error.message.replace(/^\d+\s+/, '').trim();
            if (message.length > 0) return message;
        }
        return fallback;
    };

    const batchUpload = useBatchUpload<FounderPhoto>({
        maxFiles: MAX_BATCH_UPLOAD_FILES,
        validateFile: (file) =>
            file.size > MAX_UPLOAD_BYTES
                ? `Plik ${file.name} przekracza limit ${MAX_UPLOAD_MB}MB`
                : null,
        getErrorMessage: (error) => getErrorMessage(error, 'Nie udało się przesłać zdjęcia'),
        uploadFile: async (file, onProgress) => {
            const response = await adminApi.uploadFounderPhoto(
                file,
                {
                    staff_id: uploadStaffId,
                    display_name: uploadDisplayName || undefined,
                    display_title: uploadDisplayTitle || undefined,
                },
                onProgress
            );
            if (!response.data) {
                throw new Error('Nie udało się zapisać zdjęcia');
            }
            return response.data;
        },
    });

    // ── Delete progress helpers (mirrors SectionEditor) ──

    const clearDeleteProgressTimer = useCallback(() => {
        if (deleteProgressResetRef.current) {
            clearTimeout(deleteProgressResetRef.current);
            deleteProgressResetRef.current = null;
        }
    }, []);

    const scheduleDeleteProgressReset = useCallback(() => {
        clearDeleteProgressTimer();
        deleteProgressResetRef.current = setTimeout(() => {
            setDeleteOperation({
                status: 'idle',
                percentage: 0,
                total: 0,
                deleted: 0,
                failed: 0,
                currentLabel: null,
            });
        }, 4000);
    }, [clearDeleteProgressTimer]);

    const startDeleteProgress = useCallback(
        (total: number, currentLabel: string) => {
            clearDeleteProgressTimer();
            setDeleteOperation({
                status: 'running',
                percentage: total > 1 ? 6 : 18,
                total,
                deleted: 0,
                failed: 0,
                currentLabel,
            });
        },
        [clearDeleteProgressTimer]
    );

    const updateDeleteProgress = useCallback(
        (
            processedCount: number,
            total: number,
            deletedCount: number,
            failedCount: number,
            currentLabel: string | null
        ) => {
            clearDeleteProgressTimer();
            setDeleteOperation({
                status: 'running',
                percentage: Math.min(96, Math.max(8, Math.round((processedCount / total) * 100))),
                total,
                deleted: deletedCount,
                failed: failedCount,
                currentLabel,
            });
        },
        [clearDeleteProgressTimer]
    );

    const finishDeleteProgress = useCallback(
        (
            finishStatus: 'success' | 'error',
            total: number,
            deletedCount: number,
            failedCount: number,
            currentLabel: string | null,
            errorMessage?: string
        ) => {
            clearDeleteProgressTimer();
            setDeleteOperation({
                status: finishStatus,
                percentage: 100,
                total,
                deleted: deletedCount,
                failed: failedCount,
                currentLabel,
                errorMessage,
            });
            scheduleDeleteProgressReset();
        },
        [clearDeleteProgressTimer, scheduleDeleteProgressReset]
    );

    useEffect(() => {
        return () => {
            clearDeleteProgressTimer();
        };
    }, [clearDeleteProgressTimer]);

    // ── Data loading ──

    const loadPhotos = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getFounderPhotos();
            if (response.data) {
                setPhotos(response.data);
            }
        } catch (error) {
            logger.error('Failed to load founder photos:', { error });
        } finally {
            setLoading(false);
        }
    }, []);

    const loadStaff = useCallback(async () => {
        try {
            const response = await adminApi.getStaff(true);
            if (response.data) {
                setStaffOptions(
                    (response.data as Array<{ id: number; name: string; title: string }>).map(
                        (s) => ({
                            id: s.id,
                            name: s.name,
                            title: s.title,
                        })
                    )
                );
            }
        } catch (error) {
            logger.error('Failed to load staff:', { error });
        }
    }, []);

    useEffect(() => {
        loadPhotos();
        loadStaff();
    }, [loadPhotos, loadStaff]);

    // ── Upload handlers ──

    const setUploadStatus = useCallback((successful: number, failed: number) => {
        if (failed === 0) {
            setStatus({
                type: 'success',
                message: successful === 1 ? 'Zdjęcie przesłane' : `Przesłano ${successful} zdjęć`,
            });
            return;
        }

        if (successful > 0) {
            setStatus({
                type: 'error',
                message: `Przesłano ${successful} z ${successful + failed} zdjęć. Nieudane pliki możesz ponowić poniżej.`,
            });
            return;
        }

        setStatus({
            type: 'error',
            message: 'Nie udało się przesłać wybranych zdjęć',
        });
    }, []);

    const uploadSelectedFiles = useCallback(
        async (files: File[]) => {
            try {
                const summary = await batchUpload.startUpload(files);

                if (summary.successful > 0) {
                    await loadPhotos();
                }

                setUploadStatus(summary.successful, summary.failed);
                setTimeout(() => setStatus(null), 4000);
            } catch (error) {
                setStatus({
                    type: 'error',
                    message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
                });
            }
        },
        [batchUpload, loadPhotos, setUploadStatus]
    );

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        try {
            await uploadSelectedFiles(Array.from(files));
        } catch (error) {
            setStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
            });
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleRetryFailed = useCallback(async () => {
        setRetryingFailed(true);

        try {
            const summary = await batchUpload.retryFailed();

            if (summary.successful > 0) {
                await loadPhotos();
            }

            setUploadStatus(summary.successful, summary.failed);
            setTimeout(() => setStatus(null), 4000);
        } catch (error) {
            setStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się ponowić wysyłki'),
            });
        } finally {
            setRetryingFailed(false);
        }
    }, [batchUpload, loadPhotos, setUploadStatus]);

    // ── Single delete ──

    const handleDelete = async (id: number) => {
        if (deleting) return;
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        const photoLabel =
            photos.find((p) => p.id === id)?.display_name ||
            photos.find((p) => p.id === id)?.original_name ||
            'Zdjęcie';
        setDeleting(true);
        startDeleteProgress(1, photoLabel);

        try {
            await adminApi.deleteFounderPhoto(id);
            setPhotos((prev) => prev.filter((p) => p.id !== id));
            setSelectedIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
            finishDeleteProgress('success', 1, 1, 0, photoLabel);
            setStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setStatus(null), 4000);
        } catch (error) {
            logger.error('Delete failed:', { error });
            finishDeleteProgress(
                'error',
                1,
                0,
                1,
                photoLabel,
                getErrorMessage(error, 'Nie udało się usunąć zdjęcia')
            );
            setStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęcia'),
            });
        } finally {
            setDeleting(false);
        }
    };

    // ── Multi-select / batch delete ──

    const toggleSelect = (photoId: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(photoId)) {
                next.delete(photoId);
            } else {
                next.add(photoId);
            }
            return next;
        });
    };

    const selectAll = () => setSelectedIds(new Set(photos.map((p) => p.id)));
    const deselectAll = () => setSelectedIds(new Set());

    const handleDeleteSelected = async () => {
        if (selectedIds.size === 0 || deleting) return;
        if (!confirm(`Czy na pewno chcesz usunąć ${selectedIds.size} zaznaczonych zdjęć?`)) return;

        const ids = Array.from(selectedIds);
        const photoLabelById = new Map(
            photos.map((p) => [p.id, p.display_name || p.original_name || 'Zdjęcie'])
        );

        setDeleting(true);
        let deletedCount = 0;
        let failedCount = 0;
        startDeleteProgress(selectedIds.size, photoLabelById.get(ids[0]) || 'Zdjęcie');

        for (const [index, photoId] of ids.entries()) {
            const currentLabel = photoLabelById.get(photoId) || `Zdjęcie ${index + 1}`;
            try {
                await adminApi.deleteFounderPhoto(photoId);
                deletedCount++;
            } catch {
                failedCount++;
            }

            updateDeleteProgress(
                index + 1,
                ids.length,
                deletedCount,
                failedCount,
                index + 1 < ids.length ? (photoLabelById.get(ids[index + 1]) ?? null) : currentLabel
            );
        }

        await loadPhotos();
        setSelectedIds(new Set());
        setSelectMode(false);
        setDeleting(false);

        if (failedCount === 0) {
            finishDeleteProgress('success', ids.length, deletedCount, 0, `${deletedCount} zdjęć`);
            setStatus({ type: 'success', message: `Usunięto ${deletedCount} zdjęć` });
        } else {
            finishDeleteProgress(
                'error',
                ids.length,
                deletedCount,
                failedCount,
                `${deletedCount}/${ids.length} zdjęć`,
                `Usunięto ${deletedCount}, nie udało się: ${failedCount}`
            );
            setStatus({
                type: 'error',
                message: `Usunięto ${deletedCount}, nie udało się: ${failedCount}`,
            });
        }
        setTimeout(() => setStatus(null), 4000);
    };

    const exitSelectMode = () => {
        setSelectMode(false);
        setSelectedIds(new Set());
    };

    // ── Edit handler ──

    const handleEdit = async (id: number, data: Record<string, unknown>) => {
        const response = await adminApi.updateFounderPhoto(
            id,
            data as Parameters<typeof adminApi.updateFounderPhoto>[1]
        );
        if (response.data) {
            setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, ...response.data } : p)));
            setStatus({ type: 'success', message: 'Zaktualizowano' });
            setTimeout(() => setStatus(null), 3000);
        }
    };

    // ── Drag & drop reorder ──

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id || selectMode || reordering) return;

        const oldIndex = photos.findIndex((p) => p.id === active.id);
        const newIndex = photos.findIndex((p) => p.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = arrayMove(photos, oldIndex, newIndex);
        setPhotos(reordered);

        setReordering(true);
        try {
            await adminApi.reorderFounderPhotos(reordered.map((p) => p.id));
            setStatus({ type: 'success', message: 'Kolejność zdjęć zapisana' });
            setTimeout(() => setStatus(null), 2500);
        } catch (error) {
            logger.error('Failed to reorder founder photos:', { error });
            setStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się zapisać kolejności'),
            });
            await loadPhotos();
        } finally {
            setReordering(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => setExpanded(!expanded)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setExpanded(!expanded);
                    }}
                >
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-amber-900">
                                Zdjęcia Założycieli
                            </h3>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-600 text-white text-xs font-medium rounded-full">
                                <User size={12} />
                                Founders
                            </span>
                            <span className="text-sm text-amber-700">
                                ({photos.length} {photos.length === 1 ? 'zdjęcie' : 'zdjęć'})
                            </span>
                        </div>
                        <p className="text-sm text-amber-700">
                            Zdjęcia założycieli kliniki — wyświetlane w sekcji &quot;O nas&quot; i
                            na stronach profilowych
                        </p>
                    </div>
                    {expanded ? (
                        <ChevronUp size={20} className="text-amber-600" />
                    ) : (
                        <ChevronDown size={20} className="text-amber-600" />
                    )}
                </div>
            </div>

            {expanded && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-5 space-y-5">
                    {/* Upload area + select controls */}
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-end gap-4 flex-wrap">
                            <div className="min-w-[180px]">
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Powiąż z członkiem zespołu
                                </label>
                                <select
                                    value={uploadStaffId ?? ''}
                                    onChange={(e) =>
                                        setUploadStaffId(
                                            e.target.value ? parseInt(e.target.value, 10) : null
                                        )
                                    }
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="">— Brak —</option>
                                    {staffOptions.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="min-w-[160px]">
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Nazwa (opcjonalnie)
                                </label>
                                <input
                                    type="text"
                                    value={uploadDisplayName}
                                    onChange={(e) => setUploadDisplayName(e.target.value)}
                                    placeholder="Imię i nazwisko"
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                            <div className="min-w-[160px]">
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Tytuł (opcjonalnie)
                                </label>
                                <input
                                    type="text"
                                    value={uploadDisplayTitle}
                                    onChange={(e) => setUploadDisplayTitle(e.target.value)}
                                    placeholder="np. Współzałożyciel"
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg text-sm focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                            <div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    multiple
                                    onChange={handleUpload}
                                    className="hidden"
                                    id="founder-photo-upload"
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={batchUpload.isUploading || selectMode || reordering}
                                    className="px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
                                >
                                    <Upload size={14} />
                                    {batchUpload.isUploading ? 'Przesyłanie...' : 'Dodaj zdjęcia'}
                                </button>
                            </div>
                        </div>
                        {photos.length > 0 && !selectMode && (
                            <button
                                type="button"
                                onClick={() => setSelectMode(true)}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-[#5A6A7E] border border-[#DDE2E8] rounded-lg hover:bg-[#F7F9FB] transition-colors"
                            >
                                <CheckSquare size={15} />
                                Zaznacz do usunięcia
                            </button>
                        )}
                    </div>

                    {/* Multi-select toolbar */}
                    {selectMode && (
                        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-red-800">
                                    Zaznaczono: {selectedIds.size} / {photos.length}
                                </span>
                                <button
                                    type="button"
                                    onClick={selectAll}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors"
                                >
                                    Zaznacz wszystkie
                                </button>
                                <button
                                    type="button"
                                    onClick={deselectAll}
                                    disabled={selectedIds.size === 0}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors disabled:opacity-40"
                                >
                                    Odznacz wszystkie
                                </button>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleDeleteSelected}
                                    disabled={selectedIds.size === 0 || deleting}
                                    className="flex items-center gap-1.5 px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                                >
                                    <Trash2 size={14} />
                                    {deleting
                                        ? 'Usuwanie...'
                                        : `Usuń zaznaczone (${selectedIds.size})`}
                                </button>
                                <button
                                    type="button"
                                    onClick={exitSelectMode}
                                    disabled={deleting}
                                    className="p-2 text-[#5A6A7E] hover:text-[#5A6A7E] hover:bg-white rounded-lg transition-colors disabled:opacity-50"
                                    title="Anuluj zaznaczanie"
                                >
                                    <XCircle size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Status feedback */}
                    {status && (
                        <AdminStatusPanel
                            status={status.type}
                            message={status.message}
                            title={
                                status.type === 'success'
                                    ? 'Sekcja zaktualizowana'
                                    : 'Sekcja wymaga uwagi'
                            }
                        />
                    )}

                    {/* Upload progress */}
                    <BatchUploadProgressPanel
                        items={batchUpload.items}
                        stats={batchUpload.stats}
                        isUploading={batchUpload.isUploading}
                        onRetryFailed={handleRetryFailed}
                        retrying={retryingFailed}
                    />

                    {/* Delete progress */}
                    <AdminOperationProgressPanel
                        title="Postęp usuwania"
                        description={
                            deleteOperation.status === 'running'
                                ? 'Usuwanie zdjęć założycieli trwa. Pasek aktualizuje się po każdym zakończonym żądaniu.'
                                : deleteOperation.status === 'error'
                                  ? 'Operacja usuwania zakończyła się częściowo lub całkowicie błędem.'
                                  : 'Usuwanie zdjęć założycieli zakończyło się pomyślnie.'
                        }
                        status={deleteOperation.status}
                        percentage={deleteOperation.percentage}
                        currentItemLabel={deleteOperation.currentLabel}
                        currentItemPrefix="Bieżące zdjęcie:"
                        stats={[
                            { label: 'Usunięte', value: deleteOperation.deleted, tone: 'success' },
                            {
                                label: 'W toku',
                                value: deleteOperation.status === 'running' ? 1 : 0,
                                tone: 'info',
                            },
                            {
                                label: 'Pozostałe',
                                value: Math.max(
                                    0,
                                    deleteOperation.total -
                                        deleteOperation.deleted -
                                        deleteOperation.failed
                                ),
                                tone: 'neutral',
                            },
                            {
                                label: 'Błędy',
                                value: deleteOperation.failed,
                                tone: deleteOperation.failed > 0 ? 'danger' : 'neutral',
                            },
                        ]}
                        issues={
                            deleteOperation.errorMessage
                                ? [
                                      {
                                          id: 'delete-error-founder-photos',
                                          label:
                                              deleteOperation.currentLabel ?? 'Zdjęcia Założycieli',
                                          message: deleteOperation.errorMessage,
                                      },
                                  ]
                                : []
                        }
                    />

                    {reordering && (
                        <div className="text-xs text-[#5A6A7E]">
                            Zapisywanie nowej kolejności...
                        </div>
                    )}

                    {/* Photos grid */}
                    {photos.length === 0 && !batchUpload.isUploading ? (
                        <div className="text-center py-12 text-[#8FA0B4]">
                            <User size={40} className="mx-auto mb-3 opacity-40" />
                            <p>Brak zdjęć założycieli. Dodaj pierwsze zdjęcie powyżej.</p>
                        </div>
                    ) : (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={photos.map((p) => p.id)}
                                strategy={rectSortingStrategy}
                            >
                                <div
                                    className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 ${
                                        reordering ? 'opacity-70 pointer-events-none' : ''
                                    }`}
                                >
                                    {photos.map((photo, idx) => (
                                        <SortableFounderTile
                                            key={photo.id}
                                            photo={photo}
                                            index={idx}
                                            selectMode={selectMode}
                                            isSelected={selectedIds.has(photo.id)}
                                            onDelete={handleDelete}
                                            onEdit={setEditingPhoto}
                                            onToggleSelect={toggleSelect}
                                            onPreview={setPreviewPhoto}
                                            disableActions={deleting || reordering}
                                        />
                                    ))}
                                </div>
                            </SortableContext>
                        </DndContext>
                    )}

                    {/* Photo preview lightbox */}
                    {previewPhoto && (
                        <div
                            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                            onClick={() => setPreviewPhoto(null)}
                        >
                            <div
                                className="relative max-w-4xl max-h-[90vh]"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={() => setPreviewPhoto(null)}
                                    className="absolute -top-12 right-0 text-white hover:text-[#8FA0B4]"
                                >
                                    <XCircle size={24} />
                                </button>
                                <Image
                                    src={getPhotoUrl(previewPhoto.url)}
                                    alt={
                                        previewPhoto.alt_text ||
                                        previewPhoto.display_name ||
                                        previewPhoto.original_name ||
                                        ''
                                    }
                                    className="max-w-full max-h-[80vh] rounded-lg"
                                    width={previewPhoto.width || 1200}
                                    height={previewPhoto.height || 800}
                                    unoptimized
                                />
                                <div className="mt-4 text-white text-sm">
                                    <p>
                                        {previewPhoto.display_name ||
                                            previewPhoto.original_name ||
                                            'Zdjęcie'}
                                    </p>
                                    {previewPhoto.display_title && (
                                        <p className="text-[#8FA0B4]">
                                            {previewPhoto.display_title}
                                        </p>
                                    )}
                                    <p className="text-[#8FA0B4]">
                                        {previewPhoto.width || '?'}x{previewPhoto.height || '?'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Edit modal */}
            {editingPhoto && (
                <EditModal
                    photo={editingPhoto}
                    staffOptions={staffOptions}
                    onSave={handleEdit}
                    onClose={() => setEditingPhoto(null)}
                />
            )}
        </div>
    );
}
