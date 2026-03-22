import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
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
import BatchUploadProgressPanel from './BatchUploadProgressPanel';
import { MAX_BATCH_UPLOAD_FILES, useBatchUpload } from './useBatchUpload';

export default function ImageManager() {
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
    const MAX_UPLOAD_MB = 25;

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
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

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

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;

        try {
            await adminApi.deleteImage(id);
            await Promise.all([loadImages(), loadCategories()]);
            setSelectedImage(null);
            setSaveStatus({ type: 'success', message: 'Zdjęcie usunięte' });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to delete image:', { error: error });
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęcia'),
            });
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
        if (selectedIds.size === 0) return;
        const count = selectedIds.size;
        if (!confirm(`Czy na pewno chcesz usunąć ${count} zdjęć?`)) return;

        setDeleting(true);
        try {
            await adminApi.deleteImages(Array.from(selectedIds));
            setSelectedIds(new Set());
            setSelectMode(false);
            await Promise.all([loadImages(), loadCategories()]);
            setSaveStatus({ type: 'success', message: `Usunięto ${count} zdjęć` });
            setTimeout(() => setSaveStatus(null), 4000);
        } catch (error) {
            logger.error('Failed to bulk delete images:', { error: error });
            setSaveStatus({
                type: 'error',
                message: getErrorMessage(error, 'Nie udało się usunąć zdjęć'),
            });
        } finally {
            setDeleting(false);
        }
    }, [selectedIds, loadImages, loadCategories, getErrorMessage]);

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-[#1A2332]">Galeria zdjęć</h2>
                {images.length > 0 && (
                    <button
                        onClick={() => {
                            setSelectMode(!selectMode);
                            if (selectMode) setSelectedIds(new Set());
                        }}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                            selectMode
                                ? 'bg-[#1D5394] text-white'
                                : 'bg-[#F0F4F8] hover:bg-[#E8ECF0] text-[#5A6A7E]'
                        }`}
                    >
                        {selectMode ? 'Anuluj' : 'Wybierz'}
                    </button>
                )}
            </div>

            {/* Bulk Action Bar */}
            {selectMode && (
                <div className="flex items-center gap-4 mb-4 p-4 bg-[#F0F4F8] rounded-lg">
                    <span className="text-[#5A6A7E]">
                        Wybrano: <strong>{selectedIds.size}</strong> z {images.length}
                    </span>
                    <button
                        onClick={handleSelectAll}
                        className="flex items-center gap-2 text-[#1D5394] hover:underline"
                    >
                        {selectedIds.size === images.length && images.length > 0 ? (
                            <>
                                <CheckSquare size={18} />
                                Odznacz wszystkie
                            </>
                        ) : (
                            <>
                                <Square size={18} />
                                Zaznacz wszystkie
                            </>
                        )}
                    </button>
                    {selectedIds.size > 0 && (
                        <button
                            onClick={handleBulkDelete}
                            disabled={deleting}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors ml-auto"
                        >
                            <Trash2 size={18} />
                            {deleting ? 'Usuwanie...' : `Usuń ${selectedIds.size} zdjęć`}
                        </button>
                    )}
                </div>
            )}

            {/* Categories */}
            <div className="flex gap-2 mb-6 flex-wrap">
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
                <label className="inline-block">
                    <span
                        className={`px-6 py-2 rounded-lg transition-colors ${batchUpload.isUploading ? 'bg-[#A8B6C8] text-white cursor-not-allowed' : 'bg-[#1D5394] text-white cursor-pointer hover:bg-[#174680]'}`}
                    >
                        {batchUpload.isUploading ? 'Przesyłanie...' : 'Wybierz pliki'}
                    </span>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                        disabled={batchUpload.isUploading}
                    />
                </label>
            </div>

            <BatchUploadProgressPanel
                items={batchUpload.items}
                stats={batchUpload.stats}
                isUploading={batchUpload.isUploading}
                onRetryFailed={handleRetryFailed}
                retrying={retryingFailed}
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
                                    ? 'ring-4 ring-red-500'
                                    : 'hover:ring-2 hover:ring-[#1D5394]'
                            }`}
                        >
                            {selectMode && (
                                <div className="absolute top-2 left-2 z-10">
                                    {isSelected ? (
                                        <CheckSquare
                                            size={24}
                                            className="text-red-500 bg-white rounded"
                                        />
                                    ) : (
                                        <Square
                                            size={24}
                                            className="text-white bg-white/50 rounded"
                                        />
                                    )}
                                </div>
                            )}
                            <Image
                                src={getImageUrl(image.url)}
                                alt={image.alt_text || image.original_name}
                                className="w-full h-full object-cover"
                                fill
                                sizes="(max-width: 768px) 50vw, 16vw"
                                unoptimized
                            />
                            {!selectMode && (
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete(image.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all"
                                    >
                                        <Trash2 size={16} />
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
