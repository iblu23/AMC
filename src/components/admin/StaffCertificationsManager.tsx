import { logger } from '@/lib/client-logger';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';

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

    useEffect(() => {
        fetchPhotos();
    }, [staffId]);

    const fetchPhotos = async () => {
        try {
            const token = localStorage.getItem('admin_token') || localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications/photos`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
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
            const token = localStorage.getItem('admin_token') || localStorage.getItem('adminToken');
            const formData = new FormData();
            files.forEach((file) => formData.append('photos', file));

            const response = await fetch(`/api/staff/${staffId}/certifications/photos`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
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

    const handlePhotoDelete = async (photoId: number) => {
        if (!confirm('Are you sure you want to delete this photo?')) {
            return;
        }

        try {
            const token = localStorage.getItem('admin_token') || localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications/photos/${photoId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();
            if (data.success) {
                await fetchPhotos();
            } else {
                alert('Failed to delete photo: ' + data.error);
            }
        } catch (error) {
            logger.error('Error deleting photo:', { error: error });
            alert('Failed to delete photo');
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
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {photos.map((photo) => (
                        <div
                            key={photo.id}
                            className="relative group aspect-square rounded-lg overflow-hidden border border-[#DDE2E8] bg-[#F0F4F8]"
                        >
                            <Image
                                src={photo.url}
                                alt={photo.alt_text || 'Certificate'}
                                className="w-full h-full object-cover"
                                fill
                                sizes="(max-width: 768px) 50vw, 25vw"
                                unoptimized
                            />
                            <button
                                onClick={() => handlePhotoDelete(photo.id)}
                                className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Delete photo"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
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
