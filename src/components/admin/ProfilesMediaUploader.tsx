import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { adminApi, type ProfilesMediaItem } from '../../services/adminApi';
import { Upload, X, Loader2, GripVertical, Image as ImageIcon } from 'lucide-react';
import MedicalUploadProgress, { UploadStatus } from './MedicalUploadProgress';

interface ProfilesMediaUploaderProps {
    entityType: string;
    entityId: number | null;
}

export default function ProfilesMediaUploader({
    entityType,
    entityId,
}: ProfilesMediaUploaderProps) {
    const [profilePhoto, setProfilePhoto] = useState<ProfilesMediaItem | null>(null);
    const [descPhotos, setDescPhotos] = useState<ProfilesMediaItem[]>([]);
    const [loading, setLoading] = useState(false);

    const [uploadingProfile, setUploadingProfile] = useState(false);
    const [profileUploadProgress, setProfileUploadProgress] = useState(0);
    const [profileUploadStatus, setProfileUploadStatus] = useState<UploadStatus>('idle');
    const [profileUploadLabel, setProfileUploadLabel] = useState<string | null>(null);

    const [uploadingDesc, setUploadingDesc] = useState(false);
    const [descUploadProgress, setDescUploadProgress] = useState(0);
    const [descUploadStatus, setDescUploadStatus] = useState<UploadStatus>('idle');
    const [descUploadLabel, setDescUploadLabel] = useState<string | null>(null);
    const [descUploadTotal, setDescUploadTotal] = useState(0);

    const [dragOver, setDragOver] = useState<'profile' | 'desc' | null>(null);

    const loadMedia = useCallback(async () => {
        if (!entityId) return;
        setLoading(true);
        try {
            const response = await adminApi.getProfilesMedia(entityType, entityId);
            if (response.data) {
                setProfilePhoto(response.data.profile);
                setDescPhotos(response.data.descPhotos);
            }
        } catch (error) {
            logger.error('Failed to load profiles media:', { error: error });
        } finally {
            setLoading(false);
        }
    }, [entityType, entityId]);

    useEffect(() => {
        loadMedia();
    }, [loadMedia]);

    const handleProfileUpload = async (file: File) => {
        if (!entityId) return;
        setUploadingProfile(true);
        setProfileUploadStatus('uploading');
        setProfileUploadProgress(0);
        setProfileUploadLabel(file.name);

        try {
            const response = await adminApi.uploadProfilePhoto(
                entityType,
                entityId,
                file,
                undefined,
                (progress) => {
                    setProfileUploadProgress(progress);
                }
            );
            setProfileUploadProgress(100);
            setProfileUploadStatus('success');

            if (response.data) {
                setProfilePhoto(response.data);
            }

            setTimeout(() => {
                setProfileUploadStatus('idle');
                setUploadingProfile(false);
                setProfileUploadLabel(null);
            }, 1500);
        } catch (error) {
            setProfileUploadStatus('error');
            logger.error('Failed to upload profile photo:', { error: error });

            setTimeout(() => {
                setProfileUploadStatus('idle');
                setUploadingProfile(false);
                setProfileUploadLabel(null);
            }, 2000);
        }
    };

    const handleDescUpload = async (files: File[]) => {
        if (!entityId) return;
        setUploadingDesc(true);
        setDescUploadStatus('uploading');
        setDescUploadProgress(0);
        setDescUploadTotal(files.length);
        setDescUploadLabel(files.length === 1 ? files[0].name : `${files.length} plików`);

        try {
            const response = await adminApi.uploadDescPhotos(
                entityType,
                entityId,
                files,
                undefined,
                (progress) => {
                    setDescUploadProgress(progress);
                }
            );
            setDescUploadProgress(100);
            setDescUploadStatus('success');

            const uploaded = response.data;
            if (uploaded) {
                setDescPhotos((prev) => [...prev, ...uploaded]);
            }

            setTimeout(() => {
                setDescUploadStatus('idle');
                setUploadingDesc(false);
                setDescUploadLabel(null);
                setDescUploadTotal(0);
            }, 1500);
        } catch (error) {
            setDescUploadStatus('error');
            logger.error('Failed to upload desc photos:', { error: error });

            setTimeout(() => {
                setDescUploadStatus('idle');
                setUploadingDesc(false);
                setDescUploadLabel(null);
                setDescUploadTotal(0);
            }, 2000);
        }
    };

    const handleDeleteMedia = async (id: number, type: 'profile' | 'desc') => {
        try {
            await adminApi.deleteProfilesMedia(id);
            if (type === 'profile') {
                setProfilePhoto(null);
            } else {
                setDescPhotos((prev) => prev.filter((p) => p.id !== id));
            }
        } catch (error) {
            logger.error('Failed to delete media:', { error: error });
        }
    };

    const handleDrop = (e: React.DragEvent, target: 'profile' | 'desc') => {
        e.preventDefault();
        setDragOver(null);
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
        if (files.length === 0) return;

        if (target === 'profile') {
            handleProfileUpload(files[0]);
        } else {
            handleDescUpload(files);
        }
    };

    const handleDragOver = (e: React.DragEvent, target: 'profile' | 'desc') => {
        e.preventDefault();
        setDragOver(target);
    };

    if (!entityId) {
        return (
            <div className="border border-amber-200 rounded-xl bg-amber-50/30 p-4">
                <p className="text-sm text-amber-700">
                    Najpierw zapisz element, aby dodać zdjęcia.
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center gap-2 py-4 text-[#5A6A7E]">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Ładowanie zdjęć...</span>
            </div>
        );
    }

    return (
        <div className="border border-blue-200 rounded-xl bg-blue-50/30 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-blue-200">
                <ImageIcon size={18} className="text-[#1D5394]" />
                <span className="text-sm font-semibold text-blue-800">
                    Zdjęcia (izolowane od galerii)
                </span>
            </div>

            <div className="p-4 space-y-4">
                {/* Profile Photo */}
                <div>
                    <label className="text-xs font-medium text-[#5A6A7E] mb-2 block">
                        Zdjęcie profilowe (headshot)
                    </label>
                    <div
                        onDrop={(e) => handleDrop(e, 'profile')}
                        onDragOver={(e) => handleDragOver(e, 'profile')}
                        onDragLeave={() => setDragOver(null)}
                        className={`relative border-2 border-dashed rounded-xl p-3 transition-colors ${
                            dragOver === 'profile'
                                ? 'border-blue-400 bg-blue-50'
                                : 'border-[#DDE2E8] hover:border-blue-300'
                        }`}
                    >
                        {uploadingProfile ? (
                            <div className="py-2">
                                <MedicalUploadProgress
                                    progress={profileUploadProgress}
                                    status={profileUploadStatus}
                                    title="Przesyłanie zdjęcia profilowego"
                                    currentItemLabel={profileUploadLabel}
                                    totalItems={1}
                                    successMessage="Zdjęcie profilowe zostało przesłane pomyślnie."
                                    errorMessage="Nie udało się przesłać zdjęcia profilowego."
                                    className="border-blue-100"
                                />
                            </div>
                        ) : profilePhoto ? (
                            <div className="flex items-center gap-3">
                                <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-[#F0F4F8]">
                                    <Image
                                        src={profilePhoto.url}
                                        alt="Profile"
                                        className="w-full h-full object-cover"
                                        width={80}
                                        height={80}
                                        unoptimized
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-[#5A6A7E] truncate">
                                        {profilePhoto.url.split('/').pop()}
                                    </p>
                                    <div className="flex gap-2 mt-1">
                                        <label className="text-xs text-[#1D5394] hover:text-blue-800 cursor-pointer">
                                            Zmień
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) handleProfileUpload(f);
                                                }}
                                                className="hidden"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDeleteMedia(profilePhoto.id, 'profile')
                                            }
                                            className="text-xs text-red-500 hover:text-red-700"
                                        >
                                            Usuń
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center gap-2 cursor-pointer py-4">
                                <Upload size={24} className="text-[#8FA0B4]" />
                                <span className="text-xs text-[#5A6A7E]">
                                    Przeciągnij lub kliknij aby dodać zdjęcie profilowe
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleProfileUpload(f);
                                    }}
                                    className="hidden"
                                    disabled={uploadingProfile}
                                />
                            </label>
                        )}
                    </div>
                </div>

                {/* Description Photos */}
                <div>
                    <label className="text-xs font-medium text-[#5A6A7E] mb-2 block">
                        Zdjęcia opisowe / proceduralne (maks. 10)
                    </label>

                    {/* Existing photos grid */}
                    {descPhotos.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-3">
                            {descPhotos.map((photo) => (
                                <div
                                    key={photo.id}
                                    className="relative group rounded-lg overflow-hidden bg-[#F0F4F8] aspect-square"
                                >
                                    <Image
                                        src={photo.url}
                                        alt={photo.alt_text || 'Description photo'}
                                        className="w-full h-full object-cover"
                                        fill
                                        sizes="(max-width: 768px) 33vw, 20vw"
                                        unoptimized
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteMedia(photo.id, 'desc')}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 bg-red-500 text-white rounded-full transition-opacity"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                    <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-70 transition-opacity">
                                        <GripVertical size={14} className="text-white" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Upload area */}
                    {uploadingDesc ? (
                        <div className="py-2 border-2 border-dashed border-[#DDE2E8] rounded-xl bg-white/70">
                            <MedicalUploadProgress
                                progress={descUploadProgress}
                                status={descUploadStatus}
                                title="Przesyłanie zdjęć opisowych"
                                currentItemLabel={descUploadLabel}
                                totalItems={descUploadTotal || 1}
                                successMessage="Zdjęcia opisowe zostały przesłane pomyślnie."
                                errorMessage="Nie udało się przesłać zdjęć opisowych."
                                className="border-blue-100"
                            />
                        </div>
                    ) : (
                        descPhotos.length < 10 && (
                            <div
                                onDrop={(e) => handleDrop(e, 'desc')}
                                onDragOver={(e) => handleDragOver(e, 'desc')}
                                onDragLeave={() => setDragOver(null)}
                                className={`border-2 border-dashed rounded-xl transition-colors ${
                                    dragOver === 'desc'
                                        ? 'border-blue-400 bg-blue-50'
                                        : 'border-[#DDE2E8] hover:border-blue-300'
                                }`}
                            >
                                <label className="flex flex-col items-center gap-2 cursor-pointer py-6">
                                    <Upload size={24} className="text-[#8FA0B4]" />
                                    <span className="text-xs text-[#5A6A7E]">
                                        Przeciągnij lub kliknij aby dodać zdjęcia opisowe
                                    </span>
                                    <span className="text-xs text-[#8FA0B4]">
                                        {descPhotos.length}/10 zdjęć
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            if (files.length > 0) handleDescUpload(files);
                                        }}
                                        className="hidden"
                                        disabled={uploadingDesc}
                                    />
                                </label>
                            </div>
                        )
                    )}
                </div>
            </div>
        </div>
    );
}
