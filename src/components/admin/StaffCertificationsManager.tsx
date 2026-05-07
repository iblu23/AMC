import { logger } from '@/lib/client-logger';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Upload, X, Loader2, Image as ImageIcon, Trash2 } from 'lucide-react';
import { adminApi } from '@/services/adminApi';

interface CertificationPhoto {
    id: number;
    url: string;
    alt_text: string | null;
    filename: string;
    order_index: number;
    size: number;
    mime_type: string;
    width: number | null;
    height: number | null;
}

interface StaffCertificationsManagerProps {
    staffId: number;
    staffName: string;
}

export const StaffCertificationsManager: React.FC<StaffCertificationsManagerProps> = ({
    staffId,
    staffName,
}) => {
    const [photos, setPhotos] = useState<CertificationPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [batchDeleting, setBatchDeleting] = useState(false);

    useEffect(() => {
        fetchPhotos();
    }, [staffId]);

    useEffect(() => {
        setSelectedIds((prev) => {
            const next = new Set<number>();
            for (const id of prev) {
                if (photos.some((p) => p.id === id)) next.add(id);
            }
            return next.size === prev.size ? prev : next;
        });
    }, [photos]);

    const fetchPhotos = async () => {
        try {
            const token = adminApi.getToken();
            const response = await fetch(`/api/staff/${staffId}/certifications/photos`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                credentials: 'include',
            });
            const data = await response.json();
            if (data.success) {
                setPhotos(data.data || []);
            }
        } catch (error) {
            logger.error('Error fetching certification photos:', { error: error });
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoUpload = async (files: File[]) => {
        if (files.length === 0) return;
        setUploading(true);
        try {
            const token = adminApi.getToken();
            const formData = new FormData();
            files.forEach((file) => formData.append('photos', file));

            const response = await fetch(`/api/staff/${staffId}/certifications/photos`, {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                credentials: 'include',
                body: formData,
            });

            const data = await response.json();
            if (data.success) {
                await fetchPhotos();
            } else {
                alert('Failed to upload photo: ' + data.error);
            }
        } catch (error) {
            logger.error('Error uploading photo:', { error: error });
            alert('Failed to upload photo');
        } finally {
            setUploading(false);
        }
    };

    const toggleSelect = (photoId: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(photoId)) next.delete(photoId);
            else next.add(photoId);
            return next;
        });
    };

    const selectAllPhotos = () => {
        setSelectedIds(new Set(photos.map((p) => p.id)));
    };

    const clearPhotoSelection = () => {
        setSelectedIds(new Set());
    };

    const deletePhotoRequest = async (photoId: number): Promise<boolean> => {
        const token = adminApi.getToken();
        const response = await fetch(`/api/staff/${staffId}/certifications/photos/${photoId}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: 'include',
        });
        const data = (await response.json()) as { success?: boolean; error?: string };
        return Boolean(response.ok && data.success);
    };

    const handlePhotoDelete = async (photoId: number) => {
        if (!confirm('Czy na pewno usunąć to zdjęcie certyfikatu?')) {
            return;
        }

        try {
            const ok = await deletePhotoRequest(photoId);
            if (ok) {
                setSelectedIds((prev) => {
                    const next = new Set(prev);
                    next.delete(photoId);
                    return next;
                });
                await fetchPhotos();
            } else {
                alert('Nie udało się usunąć zdjęcia');
            }
        } catch (error) {
            logger.error('Error deleting photo:', { error: error });
            alert('Nie udało się usunąć zdjęcia');
        }
    };

    const handleBatchDelete = async () => {
        const ids = Array.from(selectedIds);
        if (ids.length === 0 || batchDeleting) return;

        if (
            !confirm(
                `Usunąć ${ids.length} ${ids.length === 1 ? 'wybrane zdjęcie' : 'wybrane zdjęcia'} certyfikatu?`
            )
        ) {
            return;
        }

        setBatchDeleting(true);
        try {
            const results = await Promise.all(ids.map((id) => deletePhotoRequest(id)));
            const failed = ids.filter((_, i) => !results[i]);
            await fetchPhotos();

            setSelectedIds((prev) => {
                const next = new Set(prev);
                for (const id of ids) {
                    if (!failed.includes(id)) next.delete(id);
                }
                return next;
            });

            if (failed.length > 0) {
                alert(
                    `Usunięto ${ids.length - failed.length} z ${ids.length}. Nie udało się usunąć: ${failed.length}.`
                );
            }
        } catch (error) {
            logger.error('Error batch-deleting certification photos:', { error: error });
            alert('Masowe usuwanie nie powiodło się');
        } finally {
            setBatchDeleting(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
        if (files.length > 0) {
            handlePhotoUpload(files);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2 py-4 text-[#5A6A7E]">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Loading certification photos...</span>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <ImageIcon size={18} className="text-[#1D5394]" />
                <h3 className="text-lg font-semibold text-[#1A2332]">
                    Certification Photos for {staffName}
                </h3>
            </div>

            {/* Photos Grid */}
            {photos.length > 0 && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={selectAllPhotos}
                            disabled={batchDeleting || photos.every((p) => selectedIds.has(p.id))}
                            className="px-3 py-1.5 text-sm rounded-lg border border-[#DDE2E8] text-[#1A2332] hover:bg-[#F0F4F8] transition-colors duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Zaznacz wszystkie
                        </button>
                        <button
                            type="button"
                            onClick={clearPhotoSelection}
                            disabled={batchDeleting || selectedIds.size === 0}
                            className="px-3 py-1.5 text-sm rounded-lg border border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F0F4F8] transition-colors duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Odznacz
                        </button>
                        <span className="text-sm text-[#5A6A7E]" aria-live="polite">
                            Wybrano: {selectedIds.size}
                        </span>
                        <button
                            type="button"
                            onClick={handleBatchDelete}
                            disabled={batchDeleting || selectedIds.size === 0}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {batchDeleting ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Trash2 size={16} aria-hidden />
                            )}
                            Usuń wybrane
                            {selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {photos.map((photo) => {
                            const isSelected = selectedIds.has(photo.id);
                            return (
                                <div
                                    key={photo.id}
                                    className={`relative group aspect-square rounded-lg overflow-hidden border bg-[#F0F4F8] transition-[box-shadow,ring] duration-200 ease-in-out ${
                                        isSelected
                                            ? 'border-[#1D5394] ring-2 ring-[#1D5394] ring-offset-2'
                                            : 'border-[#DDE2E8]'
                                    }`}
                                >
                                    <Image
                                        src={photo.url}
                                        alt={photo.alt_text || 'Certificate'}
                                        className="w-full h-full object-cover"
                                        fill
                                        sizes="(max-width: 768px) 50vw, 25vw"
                                        unoptimized
                                    />
                                    <label className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/95 text-[#1A2332] text-xs font-medium shadow-sm cursor-pointer hover:bg-white transition-colors duration-200 ease-in-out">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleSelect(photo.id)}
                                            disabled={batchDeleting}
                                            className="rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394]"
                                            aria-label={`Zaznacz certyfikat: ${photo.filename || photo.id}`}
                                        />
                                        Wybierz
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => handlePhotoDelete(photo.id)}
                                        disabled={batchDeleting}
                                        className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 ease-in-out disabled:opacity-40"
                                        title="Usuń to zdjęcie"
                                    >
                                        <X className="w-4 h-4" aria-hidden />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Upload Area */}
            <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`border-2 border-dashed rounded-xl transition-colors ${
                    dragOver
                        ? 'border-[#1D5394] bg-[#EAF1FB]'
                        : 'border-[#DDE2E8] hover:border-[#DDE2E8]'
                }`}
            >
                <label className="flex flex-col items-center gap-2 cursor-pointer py-8">
                    {uploading ? (
                        <Loader2 size={32} className="text-[#8FA0B4] animate-spin" />
                    ) : (
                        <Upload size={32} className="text-[#8FA0B4]" />
                    )}
                    <span className="text-sm text-[#5A6A7E]">
                        {uploading
                            ? 'Uploading...'
                            : 'Drag & drop or click to upload certification photos'}
                    </span>
                    <span className="text-xs text-[#8FA0B4]">
                        {photos.length} photo{photos.length !== 1 ? 's' : ''} uploaded
                    </span>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length > 0) handlePhotoUpload(files);
                        }}
                        className="hidden"
                        disabled={uploading}
                    />
                </label>
            </div>
        </div>
    );
};

export default StaffCertificationsManager;
