import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { adminApi, type GalleryImage } from '../../services/adminApi';
import { getImageUrl } from '../../services/galleryApi';
import {
    Upload,
    Trash2,
    X,
    Image as ImageIcon,
    FolderOpen,
    CheckSquare,
    Square,
} from 'lucide-react';
import SaveStatusBar from '../../components/admin/SaveStatusBar';
import AdminOperationProgressPanel from './AdminOperationProgressPanel';
import BatchUploadProgressPanel from './BatchUploadProgressPanel';
import { MAX_BATCH_UPLOAD_FILES, useBatchUpload } from './useBatchUpload';

type DeleteOperationState = {
    status: 'idle' | 'running' | 'success' | 'error';
    percentage: number;
    total: number;
    deleted: number;
    failed: number;
    currentLabel: string | null;
    errorMessage?: string;
};

export default function ImageManager() {
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
    const MAX_UPLOAD_MB = 25;
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [images, setImages] = useState<GalleryImage[]>([]);
    const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
    const [loading, setLoading] = useState(true);
    const [retryingFailed, setRetryingFailed] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [selectMode, setSelectMode] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteOperation, setDeleteOperation] = useState<DeleteOperationState>({
        status: 'idle',
        percentage: 0,
        total: 0,
        deleted: 0,
        failed: 0,
        currentLabel: null,
    });
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const deleteProgressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const deleteProgressResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const getErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof Error) {
            const message = error.message.replace(/^\d+\s+/, '').trim();
            if (message.length > 0) return message;
        }
        return fallback;
    };

    const batchUpload = useBatchUpload<GalleryImage>({
        maxFiles: MAX_BATCH_UPLOAD_FILES,
        validateFile: (file) =>
            file.size > MAX_UPLOAD_BYTES
                ? `Plik ${file.name} przekracza limit ${MAX_UPLOAD_MB}MB`
                : null,
        getErrorMessage: (error) => getErrorMessage(error, 'Nie udało się przesłać zdjęcia'),
        uploadFile: async (file, onProgress) => {
            const response = await adminApi.uploadImage(
                file,
                selectedCategory || 'gallery',
                undefined,
                onProgress
            );

            if (!response.data) {
                throw new Error('Nie udało się zapisać przesłanego zdjęcia');
            }

            return response.data;
        },
    });

    const clearDeleteProgressTimers = useCallback(() => {
        if (deleteProgressIntervalRef.current) {
            clearInterval(deleteProgressIntervalRef.current);
            deleteProgressIntervalRef.current = null;
        }

        if (deleteProgressResetRef.current) {
            clearTimeout(deleteProgressResetRef.current);
            deleteProgressResetRef.current = null;
        }
    }, []);

    const scheduleDeleteProgressReset = useCallback(() => {
        if (deleteProgressResetRef.current) {
            clearTimeout(deleteProgressResetRef.current);
        }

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
    }, []);

    const startDeleteProgress = useCallback(
        (total: number, currentLabel: string) => {
            clearDeleteProgressTimers();
            setDeleteOperation({
                status: 'running',
                percentage: total > 1 ? 10 : 18,
                total,
                deleted: 0,
                failed: 0,
                currentLabel,
            });

            deleteProgressIntervalRef.current = setInterval(() => {
                setDeleteOperation((previous) => {
                    if (previous.status !== 'running') {
                        return previous;
                    }

                    return {
                        ...previous,
                        percentage: Math.min(
                            previous.percentage + (previous.total > 1 ? 6 : 10),
                            88
                        ),
                    };
                });
            }, 250);
        },
        [clearDeleteProgressTimers]
    );

    const finishDeleteProgress = useCallback(
        (
            status: 'success' | 'error',
            total: number,
            deletedCount: number,
            failedCount: number,
            currentLabel: string,
            errorMessage?: string
        ) => {
            clearDeleteProgressTimers();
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
        [clearDeleteProgressTimers, scheduleDeleteProgressReset]
    );

    useEffect(() => {
        return () => {
            clearDeleteProgressTimers();
        };
    }, [clearDeleteProgressTimers]);

    useEffect(() => {
        loadImages();
        loadCategories();
    }, [selectedCategory]);

    const loadImages = async () => {
        try {
            const PAGE_SIZE = 100;
            const allImages = await adminApi.fetchAllPages<GalleryImage>((page) =>
                adminApi.getImages(selectedCategory, page, PAGE_SIZE)
            );
            setImages(allImages);
        } catch (error) {
            logger.error('Failed to load images:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const response = await adminApi.getImageCategories();
            setCategories(response.data || []);
        } catch (error) {
            logger.error('Failed to load categories:', { error: error });
        }
    };

    const setBatchStatusMessage = useCallback((successful: number, failed: number) => {
        if (failed === 0) {
            setSaveStatus({
                type: 'success',
                message: successful === 1 ? 'Zdjęcie przesłane' : `Przesłano ${successful} zdjęć`,
            });
            return;
        }

        if (successful > 0) {
            setSaveStatus({
                type: 'error',
                message: `Przesłano ${successful} z ${successful + failed} zdjęć. Nieudane pliki możesz ponowić poniżej.`,
            });
            return;
        }

        setSaveStatus({
            type: 'error',
            message: 'Nie udało się przesłać wybranych zdjęć',
        });
    }, []);

    const handleBatchUpload = useCallback(
        async (files: File[]) => {
            try {
                const summary = await batchUpload.startUpload(files);

                if (summary.successful > 0) {
                    await Promise.all([loadImages(), loadCategories()]);
                }

                setBatchStatusMessage(summary.successful, summary.failed);
                setTimeout(() => setSaveStatus(null), 4000);
            } catch (error) {
                setSaveStatus({
                    type: 'error',
                    message: getErrorMessage(error, 'Nie udało się przesłać zdjęć'),
                });
            }
        },
        [batchUpload, getErrorMessage, loadCategories, loadImages, setBatchStatusMessage]
    );

    const handleRetryFailed = useCallback(async () => {
        setRetryingFailed(true);

        try {
            const summary = await batchUpload.retryFailed();

            if (summary.successful > 0) {
                await Promise.all([loadImages(), loadCategories()]);
            }

            setBatchStatusMessage(summary.successful, summary.failed);
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się ponowić wysyłki'),
            });
        } finally {
            setRetryingFailed(false);
        }
    }, [batchUpload, getErrorMessage, loadCategories, loadImages, setBatchStatusMessage]);

    const handleDrag = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            if (batchUpload.isUploading) {
                return;
            }
            if (e.type === 'dragenter' || e.type === 'dragover') {
                setDragActive(true);
            } else if (e.type === 'dragleave') {
                setDragActive(false);
            }
        },
        [batchUpload.isUploading]
    );

    const handleDrop = useCallback(
        async (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);

            if (batchUpload.isUploading) {
                return;
            }

            const files = Array.from(e.dataTransfer.files).filter((file) =>
                file.type.startsWith('image/')
            );
            if (files.length > 0) {
                await handleBatchUpload(files);
            }
        },
        [batchUpload.isUploading, handleBatchUpload]
    );

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
            await handleBatchUpload(files);
        }
        e.target.value = '';
    };

    const handleOpenFilePicker = useCallback(() => {
        if (batchUpload.isUploading) {
            return;
        }

        fileInputRef.current?.click();
    }, [batchUpload.isUploading]);

    const handleDelete = async (id: number) => {
        if (deleting) return;
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        setDeleting(true);
        startDeleteProgress(1, 'Usuwanie zdjęcia');

        try {
            await adminApi.deleteImage(id);
            await Promise.all([loadImages(), loadCategories()]);
            setSelectedImage(null);
            finishDeleteProgress('success', 1, 1, 0, 'Usuwanie zdjęcia');
            setSaveStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete image:', { error: error });
            finishDeleteProgress(
                'error',
                1,
                0,
                1,
                'Usuwanie zdjęcia',
                getErrorMessage(error, 'Nie udało się usunąć zdjęcia')
            );
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęcia'),
            });
        } finally {
            setDeleting(false);
        }
    };

    const handleToggleSelect = useCallback((id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const handleSelectAll = useCallback(() => {
        if (selectedIds.size === images.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(images.map((img) => img.id)));
        }
    }, [images, selectedIds]);

    const handleBulkDelete = useCallback(async () => {
        if (selectedIds.size === 0 || deleting) return;
        const count = selectedIds.size;
        if (!confirm(`Czy na pewno chcesz usunąć ${count} zdjęć?`)) return;

        setDeleting(true);
        startDeleteProgress(count, `Usuwanie ${count} zdjęć`);
        try {
            await adminApi.deleteImages(Array.from(selectedIds));
            setSelectedIds(new Set());
            setSelectMode(false);
            await Promise.all([loadImages(), loadCategories()]);
            finishDeleteProgress('success', count, count, 0, `Usuwanie ${count} zdjęć`);
            setSaveStatus({ type: 'success', message: `Usunięto ${count} zdjęć` });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to bulk delete images:', { error: error });
            finishDeleteProgress(
                'error',
                count,
                0,
                count,
                `Usuwanie ${count} zdjęć`,
                getErrorMessage(error, 'Nie udało się usunąć zdjęć')
            );
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęć'),
            });
        } finally {
            setDeleting(false);
        }
    }, [
        deleting,
        finishDeleteProgress,
        getErrorMessage,
        loadCategories,
        loadImages,
        selectedIds,
        startDeleteProgress,
    ]);

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    const hasImages = images.length > 0;
    const allImagesSelected = hasImages && selectedIds.size === images.length;

    return (
        <div>
            <div className="mb-4 flex justify-center text-center">
                <h2 className="text-2xl font-bold text-[#1A2332]">Galeria zdjęć</h2>
            </div>

            <div className="sticky top-0 z-20 mb-6 flex justify-center pb-2 pt-1">
                <div className="flex w-full max-w-6xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#E8ECF0] bg-white/95 p-4 shadow-[0_18px_40px_rgba(17,24,39,0.08)] backdrop-blur-sm">
                    <button
                        onClick={() => {
                            setSelectMode(!selectMode);
                            if (selectMode) setSelectedIds(new Set());
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                            selectMode
                                ? 'bg-[#1D5394] text-white'
                                : 'bg-white border border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F0F4F8]'
                        }`}
                    >
                        <CheckSquare size={16} />
                        {selectMode ? 'Tryb zaznaczania' : 'Zaznacz'}
                    </button>

                    {hasImages && selectMode && (
                        <>
                            <div className="hidden h-6 w-px bg-[#DDE2E8] md:block" />
                            <button
                                onClick={handleSelectAll}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                            >
                                {allImagesSelected ? (
                                    <>
                                        <CheckSquare size={16} />
                                        Odznacz wszystkie
                                    </>
                                ) : (
                                    <>
                                        <Square size={16} />
                                        Zaznacz wszystkie
                                    </>
                                )}
                            </button>

                            <span className="rounded-full bg-[#F7F9FB] px-3 py-2 text-sm text-[#5A6A7E]">
                                {selectedIds.size > 0
                                    ? `Wybrano ${selectedIds.size} z ${images.length}`
                                    : `${images.length} zdjęć`}
                            </span>

                            {selectedIds.size > 0 && (
                                <button
                                    onClick={handleBulkDelete}
                                    disabled={deleting}
                                    className="flex items-center gap-2 px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors"
                                >
                                    <Trash2 size={16} />
                                    {deleting
                                        ? 'Usuwanie...'
                                        : `Usuń zaznaczone (${selectedIds.size})`}
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    setSelectMode(false);
                                    setSelectedIds(new Set());
                                }}
                                className="px-3 py-2 text-sm text-[#5A6A7E] hover:bg-white rounded-lg transition-colors"
                            >
                                Anuluj
                            </button>
                        </>
                    )}

                    {hasImages && <div className="hidden h-6 w-px bg-[#DDE2E8] lg:block" />}

                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                            onClick={() => setSelectedCategory(undefined)}
                            className={`px-4 py-2 rounded-lg transition-colors ${!selectedCategory ? 'bg-[#1D5394] text-white' : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'}`}
                        >
                            Wszystkie
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.category}
                                onClick={() => setSelectedCategory(cat.category)}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${selectedCategory === cat.category ? 'bg-[#1D5394] text-white' : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'}`}
                            >
                                <FolderOpen size={16} />
                                {cat.category} ({cat.count})
                            </button>
                        ))}
                    </div>

                    <div className="hidden h-6 w-px bg-[#DDE2E8] lg:block" />

                    <button
                        type="button"
                        onClick={handleOpenFilePicker}
                        disabled={batchUpload.isUploading}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${batchUpload.isUploading ? 'cursor-not-allowed bg-[#A8B6C8] text-white' : 'bg-[#1D5394] text-white hover:bg-[#174680]'}`}
                    >
                        <Upload size={16} />
                        {batchUpload.isUploading ? 'Przesyłanie...' : 'Wybierz pliki'}
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                        disabled={batchUpload.isUploading}
                    />
                </div>
            </div>

            {/* Upload Area */}
            <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 mb-6 text-center transition-colors ${
                    dragActive
                        ? 'border-[#1D5394] bg-[#EAF1FB]'
                        : 'border-[#DDE2E8] hover:border-[#1D5394]'
                }`}
            >
                <Upload className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                <p className="text-[#5A6A7E] mb-2">Przeciągnij i upuść zdjęcia tutaj</p>
                <p className="text-[#8FA0B4] text-sm mb-1">lub</p>
                <p className="text-[#8FA0B4] text-xs mb-4">
                    JPEG/PNG/WebP/AVIF/TIFF, maks. {MAX_UPLOAD_MB}MB, do {MAX_BATCH_UPLOAD_FILES}{' '}
                    plików naraz, rekomendowane min. 1600px szerokości
                </p>
                <button
                    type="button"
                    onClick={handleOpenFilePicker}
                    disabled={batchUpload.isUploading}
                    className={`px-6 py-2 rounded-lg transition-colors ${batchUpload.isUploading ? 'bg-[#A8B6C8] text-white cursor-not-allowed' : 'bg-[#1D5394] text-white hover:bg-[#174680]'}`}
                >
                    {batchUpload.isUploading ? 'Przesyłanie...' : 'Wybierz pliki'}
                </button>
            </div>

            <BatchUploadProgressPanel
                items={batchUpload.items}
                stats={batchUpload.stats}
                isUploading={batchUpload.isUploading}
                onRetryFailed={handleRetryFailed}
                retrying={retryingFailed}
                className="mb-6"
            />

            <AdminOperationProgressPanel
                title="Postęp usuwania"
                description={
                    deleteOperation.status === 'running'
                        ? 'Usuwanie zdjęć trwa. Pasek wskazuje bieżący postęp operacji.'
                        : deleteOperation.status === 'error'
                          ? 'Operacja usuwania zakończyła się błędem. Możesz spróbować ponownie.'
                          : 'Wybrane zdjęcia zostały usunięte pomyślnie.'
                }
                status={deleteOperation.status}
                percentage={deleteOperation.percentage}
                currentItemLabel={deleteOperation.currentLabel}
                currentItemPrefix="Bieżąca operacja:"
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
                            deleteOperation.total - deleteOperation.deleted - deleteOperation.failed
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
                                  id: 'delete-error',
                                  label: deleteOperation.currentLabel ?? 'Usuwanie zdjęć',
                                  message: deleteOperation.errorMessage,
                              },
                          ]
                        : []
                }
                className="mb-6"
            />

            {/* Image Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {images.map((image) => {
                    const isSelected = selectedIds.has(image.id);
                    return (
                        <div
                            key={image.id}
                            onClick={() =>
                                selectMode ? handleToggleSelect(image.id) : setSelectedImage(image)
                            }
                            className={`aspect-square rounded-lg overflow-hidden bg-[#F0F4F8] cursor-pointer transition-all group relative ${
                                isSelected
                                    ? 'ring-4 ring-[#1D5394] ring-opacity-80'
                                    : 'hover:ring-2 hover:ring-[#1D5394]'
                            }`}
                        >
                            {/* Checkbox - visible on hover or always in select mode */}
                            <div
                                className={`absolute top-2 left-2 z-10 transition-opacity ${
                                    selectMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                }`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (!selectMode) {
                                        setSelectMode(true);
                                    }
                                    handleToggleSelect(image.id);
                                }}
                            >
                                {isSelected ? (
                                    <CheckSquare
                                        size={24}
                                        className="text-[#1D5394] bg-white rounded drop-shadow-md"
                                    />
                                ) : (
                                    <Square
                                        size={24}
                                        className="text-white bg-black/30 rounded drop-shadow-md hover:bg-black/50 transition-colors"
                                    />
                                )}
                            </div>
                            <Image
                                src={getImageUrl(image.url)}
                                alt={image.alt_text || image.original_name}
                                className={`w-full h-full object-cover transition-opacity ${
                                    selectMode && isSelected ? 'opacity-80' : ''
                                }`}
                                fill
                                sizes="(max-width: 768px) 50vw, 16vw"
                                unoptimized
                            />
                            {!selectMode && (
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-end justify-end p-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete(image.id);
                                        }}
                                        disabled={deleting}
                                        className="opacity-0 group-hover:opacity-100 p-1.5 bg-red-500 text-white rounded-md hover:bg-red-600 transition-all"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}

                {images.length === 0 && (
                    <div className="col-span-full text-center py-12 text-[#5A6A7E]">
                        <ImageIcon className="mx-auto h-12 w-12 text-[#8FA0B4] mb-4" />
                        <p>Brak zdjęć w tej kategorii</p>
                    </div>
                )}
            </div>

            <SaveStatusBar
                hasChanges={false}
                saving={batchUpload.isUploading || retryingFailed || deleting}
                onSave={() => {}}
                successMessage={saveStatus?.type === 'success' ? saveStatus.message : undefined}
                errorMessage={saveStatus?.type === 'error' ? saveStatus.message : undefined}
            />

            {/* Image Preview Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedImage(null)}
                >
                    <div
                        className="relative max-w-4xl max-h-[90vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setSelectedImage(null)}
                            className="absolute -top-12 right-0 text-white hover:text-[#8FA0B4]"
                        >
                            <X size={24} />
                        </button>
                        <Image
                            src={getImageUrl(selectedImage.url)}
                            alt={selectedImage.alt_text || ''}
                            className="max-w-full max-h-[80vh] rounded-lg"
                            width={selectedImage.width || 1200}
                            height={selectedImage.height || 800}
                            unoptimized
                        />
                        <div className="mt-4 text-white text-sm">
                            <p>{selectedImage.original_name}</p>
                            <p className="text-[#8FA0B4]">
                                {selectedImage.width}x{selectedImage.height} •{' '}
                                {Math.round(selectedImage.size / 1024)}KB
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
