import { logger } from '@/lib/client-logger';
import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type GallerySection, type GallerySectionPhoto } from '../../services/adminApi';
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
    ChevronDown,
    ChevronUp,
    GripVertical,
    Image as ImageIcon,
    CheckSquare,
    Square,
    XCircle,
    LayoutGrid,
} from 'lucide-react';
import SectionBackgroundsManager from './SectionBackgroundsManager';
import SaveStatusBar from '../../components/admin/SaveStatusBar';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import AdminOperationProgressPanel from './AdminOperationProgressPanel';
import AdminStatusPanel from './AdminStatusPanel';
import BatchUploadProgressPanel from './BatchUploadProgressPanel';
import { MAX_BATCH_UPLOAD_FILES, useBatchUpload } from './useBatchUpload';
import FounderPhotosManager from './FounderPhotosManager';

type DeleteOperationState = {
    status: 'idle' | 'running' | 'success' | 'error';
    percentage: number;
    total: number;
    deleted: number;
    failed: number;
    currentLabel: string | null;
    errorMessage?: string;
};

function getPhotoUrl(url: string): string {
    return resolveMediaUrl(url);
}

interface SectionEditorProps {
    section: GallerySection;
    onRefresh: () => void;
    defaultExpanded?: boolean;
}

interface SortablePhotoTileProps {
    photo: GallerySectionPhoto;
    index: number;
    selectMode: boolean;
    isSelected: boolean;
    disableDelete: boolean;
    onToggleSelect: (photoId: number) => void;
    onDelete: (photoId: number) => void;
    onPreview: (photo: GallerySectionPhoto) => void;
}

function SortablePhotoTile({
    photo,
    index,
    selectMode,
    isSelected,
    disableDelete,
    onToggleSelect,
    onDelete,
    onPreview,
}: SortablePhotoTileProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: photo.id,
        disabled: selectMode,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`group relative aspect-square rounded-lg overflow-hidden bg-[#F0F4F8] border-2 cursor-pointer transition-all ${
                selectMode && isSelected ? 'border-red-500 ring-2 ring-red-300' : 'border-[#DDE2E8]'
            } ${isDragging ? 'opacity-60 ring-2 ring-[#1D5394]' : ''}`}
            onClick={selectMode ? () => onToggleSelect(photo.id) : () => onPreview(photo)}
        >
            <Image
                src={getPhotoUrl(photo.url)}
                alt={photo.alt_text || photo.original_name}
                className={`w-full h-full object-cover transition-opacity ${selectMode && isSelected ? 'opacity-70' : ''}`}
                fill
                sizes="(max-width: 768px) 50vw, 20vw"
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

            {!selectMode && (
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onDelete(photo.id);
                        }}
                        disabled={disableDelete}
                        className="p-1.5 bg-red-500/90 text-white rounded-md hover:bg-red-600 transition-colors"
                        title="Usuń"
                    >
                        <Trash2 size={14} />
                    </button>
                    <button
                        type="button"
                        {...attributes}
                        {...listeners}
                        onClick={(event) => event.stopPropagation()}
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
    );
}

function SectionEditor({ section, onRefresh, defaultExpanded = false }: SectionEditorProps) {
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
    const MAX_UPLOAD_MB = 25;

    const [photos, setPhotos] = useState<GallerySectionPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [retryingFailed, setRetryingFailed] = useState(false);
    const [expanded, setExpanded] = useState(defaultExpanded);
    const [reordering, setReordering] = useState(false);
    const [sectionStatus, setSectionStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [selectMode, setSelectMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [deleting, setDeleting] = useState(false);
    const [deleteOperation, setDeleteOperation] = useState<DeleteOperationState>({
        status: 'idle',
        percentage: 0,
        total: 0,
        deleted: 0,
        failed: 0,
        currentLabel: null,
    });
    const [previewPhoto, setPreviewPhoto] = useState<GallerySectionPhoto | null>(null);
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

    const batchUpload = useBatchUpload<GallerySectionPhoto>({
        maxFiles: MAX_BATCH_UPLOAD_FILES,
        validateFile: (file) =>
            file.size > MAX_UPLOAD_BYTES
                ? `Plik ${file.name} przekracza limit ${MAX_UPLOAD_MB}MB`
                : null,
        getErrorMessage: (error) => getErrorMessage(error, 'Nie udało się przesłać zdjęcia'),
        uploadFile: async (file, onProgress) => {
            const response = await adminApi.uploadSectionPhotos(
                section.section_key,
                [file],
                undefined,
                onProgress
            );

            const uploadedPhoto = response.data?.[0];
            if (!uploadedPhoto) {
                throw new Error('Nie udało się zapisać przesłanego zdjęcia');
            }

            return uploadedPhoto;
        },
    });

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
            status: 'success' | 'error',
            total: number,
            deletedCount: number,
            failedCount: number,
            currentLabel: string | null,
            errorMessage?: string
        ) => {
            clearDeleteProgressTimer();
            setDeleteOperation({
                status,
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

    const loadPhotos = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getSectionPhotos(section.section_key);
            if (response.data) {
                setPhotos(response.data);
            }
        } catch (error) {
            logger.error('Failed to load photos:', { error: error });
        } finally {
            setLoading(false);
        }
    }, [section.section_key]);

    useEffect(() => {
        if (expanded) {
            loadPhotos();
        }
    }, [expanded, loadPhotos]);

    const setSectionUploadStatus = useCallback((successful: number, failed: number) => {
        if (failed === 0) {
            setSectionStatus({
                type: 'success',
                message: successful === 1 ? 'Zdjęcie przesłane' : `Przesłano ${successful} zdjęć`,
            });
            return;
        }

        if (successful > 0) {
            setSectionStatus({
                type: 'error',
                message: `Przesłano ${successful} z ${successful + failed} zdjęć. Nieudane pliki możesz ponowić poniżej.`,
            });
            return;
        }

        setSectionStatus({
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
                    onRefresh();
                }

                setSectionUploadStatus(summary.successful, summary.failed);
                setTimeout(() => setSectionStatus(null), 4000);
            } catch (error) {
                setSectionStatus({
                    type: 'error',
                    message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
                });
            }
        },
        [batchUpload, getErrorMessage, loadPhotos, onRefresh, setSectionUploadStatus]
    );

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        try {
            await uploadSelectedFiles(Array.from(files));
        } catch (error) {
            setSectionStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
            });
        } finally {
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleRetryFailed = useCallback(async () => {
        setRetryingFailed(true);

        try {
            const summary = await batchUpload.retryFailed();

            if (summary.successful > 0) {
                await loadPhotos();
                onRefresh();
            }

            setSectionUploadStatus(summary.successful, summary.failed);
            setTimeout(() => setSectionStatus(null), 4000);
        } catch (error) {
            setSectionStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się ponowić wysyłki'),
            });
        } finally {
            setRetryingFailed(false);
        }
    }, [batchUpload, getErrorMessage, loadPhotos, onRefresh, setSectionUploadStatus]);

    const handleDelete = async (photoId: number) => {
        if (deleting) return;
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        const photoLabel = photos.find((photo) => photo.id === photoId)?.original_name || 'Zdjęcie';
        setDeleting(true);
        startDeleteProgress(1, photoLabel);

        try {
            await adminApi.deleteSectionPhoto(section.section_key, photoId);
            setPhotos((prev) => prev.filter((p) => p.id !== photoId));
            setSelectedIds((prev) => {
                const next = new Set(prev);
                next.delete(photoId);
                return next;
            });
            onRefresh();
            finishDeleteProgress('success', 1, 1, 0, photoLabel);
            setSectionStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setSectionStatus(null), 4000);
        } catch (error) {
            logger.error('Delete failed:', { error: error });
            finishDeleteProgress(
                'error',
                1,
                0,
                1,
                photoLabel,
                getErrorMessage(error, 'Nie udało się usunąć zdjęcia')
            );
            setSectionStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęcia'),
            });
        } finally {
            setDeleting(false);
        }
    };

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
            photos.map((photo) => [photo.id, photo.original_name || 'Zdjęcie'])
        );

        setDeleting(true);
        let deletedCount = 0;
        let failedCount = 0;
        startDeleteProgress(selectedIds.size, photoLabelById.get(ids[0]) || 'Zdjęcie');

        for (const [index, photoId] of ids.entries()) {
            const currentLabel = photoLabelById.get(photoId) || `Zdjęcie ${index + 1}`;
            try {
                await adminApi.deleteSectionPhoto(section.section_key, photoId);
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
        onRefresh();

        if (failedCount === 0) {
            finishDeleteProgress('success', ids.length, deletedCount, 0, `${deletedCount} zdjęć`);
            setSectionStatus({ type: 'success', message: `Usunięto ${deletedCount} zdjęć` });
        } else {
            finishDeleteProgress(
                'error',
                ids.length,
                deletedCount,
                failedCount,
                `${deletedCount}/${ids.length} zdjęć`,
                `Usunięto ${deletedCount}, nie udało się: ${failedCount}`
            );
            setSectionStatus({
                type: 'error',
                message: `Usunięto ${deletedCount}, nie udało się: ${failedCount}`,
            });
        }
        setTimeout(() => setSectionStatus(null), 4000);
    };

    const exitSelectMode = () => {
        setSelectMode(false);
        setSelectedIds(new Set());
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id || selectMode || reordering) {
            return;
        }

        const oldIndex = photos.findIndex((photo) => photo.id === active.id);
        const newIndex = photos.findIndex((photo) => photo.id === over.id);

        if (oldIndex < 0 || newIndex < 0) {
            return;
        }

        const reordered = arrayMove(photos, oldIndex, newIndex);
        setPhotos(reordered);
        setReordering(true);

        try {
            await adminApi.reorderSectionPhotos(
                section.section_key,
                reordered.map((photo) => photo.id)
            );
            setSectionStatus({ type: 'success', message: 'Kolejność zdjęć zapisana' });
            setTimeout(() => setSectionStatus(null), 2500);
        } catch (error) {
            logger.error('Reorder failed:', { error: error });
            setSectionStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się zapisać kolejności'),
            });
            await loadPhotos();
        } finally {
            setReordering(false);
        }
    };

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] overflow-hidden">
            {/* Section Header */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between p-5 hover:bg-[#F7F9FB] transition-colors"
            >
                <div className="flex items-center gap-3">
                    <ImageIcon size={24} className="text-[#1D5394]" />
                    <div className="text-left">
                        <h3 className="text-lg font-semibold text-[#1A2332]">{section.title}</h3>
                        <p className="text-sm text-[#5A6A7E]">
                            {section.description} · {section.photo_count || 0} zdjęć
                        </p>
                    </div>
                </div>
                {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {/* Expanded Content */}
            {expanded && (
                <div className="border-t p-5 space-y-4">
                    {/* Upload & Select Controls */}
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleUpload}
                                className="hidden"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={batchUpload.isUploading || selectMode || reordering}
                                className="flex items-center gap-2 px-4 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50"
                            >
                                <Upload size={16} />
                                {batchUpload.isUploading ? 'Przesyłanie...' : 'Dodaj zdjęcia'}
                            </button>
                            <span className="text-sm text-[#8FA0B4]">
                                Max {MAX_BATCH_UPLOAD_FILES} plików na raz, JPEG/PNG/WebP/AVIF/TIFF,
                                do {MAX_UPLOAD_MB} MB
                            </span>
                        </div>
                        {photos.length > 0 && !selectMode && (
                            <button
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
                                    onClick={selectAll}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors"
                                >
                                    Zaznacz wszystkie
                                </button>
                                <button
                                    onClick={deselectAll}
                                    disabled={selectedIds.size === 0}
                                    className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded hover:bg-red-50 text-red-700 transition-colors disabled:opacity-40"
                                >
                                    Odznacz wszystkie
                                </button>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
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
                    {sectionStatus && (
                        <AdminStatusPanel
                            status={sectionStatus.type}
                            message={sectionStatus.message}
                            title={
                                sectionStatus.type === 'success'
                                    ? 'Sekcja zaktualizowana'
                                    : 'Sekcja wymaga uwagi'
                            }
                        />
                    )}

                    <BatchUploadProgressPanel
                        items={batchUpload.items}
                        stats={batchUpload.stats}
                        isUploading={batchUpload.isUploading}
                        onRetryFailed={handleRetryFailed}
                        retrying={retryingFailed}
                    />

                    <AdminOperationProgressPanel
                        title="Postęp usuwania"
                        description={
                            deleteOperation.status === 'running'
                                ? 'Usuwanie zdjęć w sekcji trwa. Pasek aktualizuje się po każdym zakończonym żądaniu.'
                                : deleteOperation.status === 'error'
                                  ? 'Operacja usuwania zakończyła się częściowo lub całkowicie błędem.'
                                  : 'Usuwanie zdjęć w sekcji zakończyło się pomyślnie.'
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
                                          id: `delete-error-${section.section_key}`,
                                          label:
                                              deleteOperation.currentLabel ??
                                              `Sekcja ${section.title}`,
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

                    {/* Photo Grid */}
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                        </div>
                    ) : photos.length === 0 ? (
                        <div className="text-center py-8 text-[#8FA0B4]">
                            <ImageIcon size={48} className="mx-auto mb-2 opacity-30" />
                            <p>Brak zdjęć w tej sekcji</p>
                        </div>
                    ) : (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={photos.map((photo) => photo.id)}
                                strategy={rectSortingStrategy}
                            >
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                    {photos.map((photo, idx) => (
                                        <SortablePhotoTile
                                            key={photo.id}
                                            photo={photo}
                                            index={idx}
                                            selectMode={selectMode}
                                            isSelected={selectedIds.has(photo.id)}
                                            disableDelete={deleting}
                                            onToggleSelect={toggleSelect}
                                            onDelete={handleDelete}
                                            onPreview={setPreviewPhoto}
                                        />
                                    ))}
                                </div>
                            </SortableContext>
                        </DndContext>
                    )}

                    {previewPhoto && (
                        <div
                            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                            onClick={() => setPreviewPhoto(null)}
                        >
                            <div
                                className="relative max-w-4xl max-h-[90vh]"
                                onClick={(event) => event.stopPropagation()}
                            >
                                <button
                                    onClick={() => setPreviewPhoto(null)}
                                    className="absolute -top-12 right-0 text-white hover:text-[#8FA0B4]"
                                >
                                    <XCircle size={24} />
                                </button>
                                <Image
                                    src={getPhotoUrl(previewPhoto.url)}
                                    alt={previewPhoto.alt_text || previewPhoto.original_name || ''}
                                    className="max-w-full max-h-[80vh] rounded-lg"
                                    width={previewPhoto.width || 1200}
                                    height={previewPhoto.height || 800}
                                    sizes="(max-width: 1024px) 92vw, 1200px"
                                />
                                <div className="mt-4 text-white text-sm">
                                    <p>{previewPhoto.original_name || 'Zdjęcie'}</p>
                                    <p className="text-[#8FA0B4]">
                                        {previewPhoto.width || '?'}x{previewPhoto.height || '?'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function GallerySectionsManager() {
    const [sections, setSections] = useState<GallerySection[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newSection, setNewSection] = useState({ section_key: '', title: '', description: '' });
    const [createError, setCreateError] = useState('');
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    const loadSections = async () => {
        try {
            setLoading(true);
            const response = await adminApi.getGallerySections();
            if (response.data) {
                setSections(response.data);
            }
        } catch (error) {
            logger.error('Failed to load gallery sections:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSections();
    }, []);

    const handleCreateSection = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateError('');

        if (!newSection.section_key.trim() || !newSection.title.trim()) {
            setCreateError('Klucz sekcji i tytuł są wymagane');
            return;
        }

        // Validate section_key format (lowercase, underscores only)
        if (!/^[a-z][a-z0-9_]*$/.test(newSection.section_key)) {
            setCreateError('Klucz sekcji może zawierać tylko małe litery, cyfry i podkreślenia');
            return;
        }

        setCreating(true);
        try {
            await adminApi.createGallerySection({
                section_key: newSection.section_key,
                title: newSection.title,
                description: newSection.description || undefined,
            });
            setNewSection({ section_key: '', title: '', description: '' });
            setShowCreateForm(false);
            await loadSections();
            setSaveStatus({ type: 'success', message: 'Sekcja utworzona' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (err) {
            setCreateError(err instanceof Error ? err.message : 'Nie udało się utworzyć sekcji');
        } finally {
            setCreating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Zarządzanie Galeriami</h2>
                    <p className="text-[#5A6A7E] mt-1">
                        Zarządzaj zdjęciami zespołu na stronie głównej i w galerii, oraz pozostałe
                        sekcje
                    </p>
                </div>
                <button
                    onClick={() => setShowCreateForm(!showCreateForm)}
                    className="px-4 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors flex items-center gap-2 text-sm font-medium"
                >
                    {showCreateForm ? 'Anuluj' : '+ Dodaj sekcję'}
                </button>
            </div>

            {/* Create Section Form */}
            {showCreateForm && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] border border-[#DDE2E8] p-5">
                    <h3 className="text-lg font-semibold text-[#1A2332] mb-4">
                        Nowa sekcja galerii
                    </h3>
                    {createError && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                            {createError}
                        </div>
                    )}
                    <form onSubmit={handleCreateSection} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Klucz sekcji
                                </label>
                                <input
                                    type="text"
                                    value={newSection.section_key}
                                    onChange={(e) =>
                                        setNewSection({
                                            ...newSection,
                                            section_key: e.target.value,
                                        })
                                    }
                                    placeholder="np. wnetrza_kliniki"
                                    required
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                                <p className="mt-1 text-xs text-[#8FA0B4]">
                                    Tylko małe litery, cyfry i podkreślenia
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Tytuł
                                </label>
                                <input
                                    type="text"
                                    value={newSection.title}
                                    onChange={(e) =>
                                        setNewSection({ ...newSection, title: e.target.value })
                                    }
                                    placeholder="np. Wnętrza Kliniki"
                                    required
                                    className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                Opis (opcjonalny)
                            </label>
                            <input
                                type="text"
                                value={newSection.description}
                                onChange={(e) =>
                                    setNewSection({ ...newSection, description: e.target.value })
                                }
                                placeholder="Krótki opis sekcji"
                                className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={creating}
                            className="px-5 py-2.5 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 text-sm font-medium"
                        >
                            {creating ? 'Tworzenie...' : 'Utwórz sekcję'}
                        </button>
                    </form>
                </div>
            )}

            {/* Section Background Images */}
            <SectionBackgroundsManager />

            {/* Founder Photos Section */}
            <FounderPhotosManager />

            {/* Page-Specific Gallery Sections */}
            <div className="space-y-6">
                <div className="border-b pb-2">
                    <h3 className="text-lg font-semibold text-[#1A2332]">
                        Galerie przypisane do stron
                    </h3>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Zdjęcia wyświetlane na konkretnych stronach serwisu
                    </p>
                </div>

                {/* Home Page Team Section */}
                {sections
                    .filter((s) => s.section_key === 'home_team')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-[#EAF1FB] border border-[#DDE2E8] rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className="text-lg font-semibold text-[#1A2332]">
                                        Zdjęcia Zespołu na Stronie Głównej
                                    </h3>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1D5394] text-white text-xs font-medium rounded-full">
                                        <LayoutGrid size={12} />
                                        Hero Grid
                                    </span>
                                </div>
                                <p className="text-sm text-[#1D5394]">
                                    Te zdjęcia wyświetlają się w karuzeli na stronie głównej (sekcja
                                    &quot;Nasz Zespół&quot;) oraz w animowanej siatce zdjęć za
                                    sekcją Hero
                                </p>
                            </div>
                            <SectionEditor
                                section={section}
                                onRefresh={loadSections}
                                defaultExpanded={(section.photo_count ?? 0) > 0}
                            />
                        </div>
                    ))}

                {/* Home Page Featured Gallery */}
                {sections
                    .filter((s) => s.section_key === 'home_featured')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className="text-lg font-semibold text-indigo-900">
                                        Wyróżniona Galeria — Strona Główna
                                    </h3>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-600 text-white text-xs font-medium rounded-full">
                                        <LayoutGrid size={12} />
                                        Hero Grid
                                    </span>
                                </div>
                                <p className="text-sm text-indigo-700">
                                    Interaktywna galeria zdjęć wyświetlana obok sekcji &quot;O
                                    nas&quot; na stronie głównej oraz w animowanej siatce zdjęć za
                                    sekcją Hero
                                </p>
                            </div>
                            <SectionEditor
                                section={section}
                                onRefresh={loadSections}
                                defaultExpanded={(section.photo_count ?? 0) > 0}
                            />
                        </div>
                    ))}

                {/* Our Center Gallery */}
                {sections
                    .filter((s) => s.section_key === 'our_center')
                    .map((section) => (
                        <div key={section.section_key} className="space-y-4">
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className="text-lg font-semibold text-emerald-900">
                                        Galeria — Nasze Centrum
                                    </h3>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-600 text-white text-xs font-medium rounded-full">
                                        <LayoutGrid size={12} />
                                        Hero Grid
                                    </span>
                                </div>
                                <p className="text-sm text-emerald-700">
                                    Zdjęcia prezentowane na stronie &quot;Nasze Centrum&quot; w
                                    sekcji technologii oraz w animowanej siatce zdjęć za sekcją Hero
                                </p>
                            </div>
                            <SectionEditor
                                section={section}
                                onRefresh={loadSections}
                                defaultExpanded={(section.photo_count ?? 0) > 0}
                            />
                        </div>
                    ))}
            </div>

            {/* Gallery Page Sections */}
            <div className="space-y-6">
                <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold text-[#1A2332] mb-2">Sekcje Galerii</h3>
                    <p className="text-sm text-[#5A6A7E] mb-4">
                        Zdjęcia wyświetlane na stronie /galeria w poszczególnych sekcjach
                    </p>
                </div>
                <div className="space-y-4">
                    {sections
                        .filter(
                            (s) =>
                                !['home_team', 'home_featured', 'our_center'].includes(
                                    s.section_key
                                )
                        )
                        .map((section) => (
                            <SectionEditor
                                key={section.section_key}
                                section={section}
                                onRefresh={loadSections}
                            />
                        ))}
                </div>
            </div>

            {sections.length === 0 && (
                <div className="text-center py-16 text-[#8FA0B4]">
                    <p>Brak sekcji galerii. Uruchom serwer, aby zasiać domyślne sekcje.</p>
                </div>
            )}

            <SaveStatusBar
                hasChanges={false}
                saving={creating}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />
        </div>
    );
}
