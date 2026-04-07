import { logger } from '@/lib/client-logger';
import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';

interface CertificationPhoto {
    id: number;
    url: string;
    alt_text: string | null;
    filename: string;
}

interface Certification {
    id: number;
    name: string;
    institution: string | null;
    year: number | null;
    photos: CertificationPhoto[];
}

interface CertificationsApiResponse {
    success?: boolean;
    data?: unknown;
}

const DEFAULT_CERTIFICATION_NAME = 'Professional Certifications';

const isCertificationPhoto = (value: unknown): value is CertificationPhoto => {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Partial<CertificationPhoto>;
    return typeof candidate.id === 'number' && typeof candidate.url === 'string';
};

const isCertification = (value: unknown): value is Certification => {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Partial<Certification>;
    return (
        typeof candidate.id === 'number' &&
        typeof candidate.name === 'string' &&
        Array.isArray(candidate.photos)
    );
};

const normalizeCertifications = (payload: unknown): Certification[] => {
    if (!Array.isArray(payload)) return [];

    const directCertifications = payload.filter(isCertification).map((cert) => ({
        ...cert,
        institution: cert.institution ?? null,
        year: cert.year ?? null,
        photos: cert.photos.filter(isCertificationPhoto),
    }));

    if (directCertifications.length > 0) return directCertifications;

    const photos = payload.filter(isCertificationPhoto);
    if (photos.length === 0) return [];

    return [
        {
            id: 0,
            name: DEFAULT_CERTIFICATION_NAME,
            institution: null,
            year: null,
            photos,
        },
    ];
};

interface CertificationsModalProps {
    staffId: number;
    staffName: string;
    isOpen: boolean;
    onClose: () => void;
}

export const CertificationsModal: React.FC<CertificationsModalProps> = ({
    staffId,
    staffName,
    isOpen,
    onClose,
}) => {
    const [certifications, setCertifications] = useState<Certification[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
    const [selectedCertId, setSelectedCertId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen && staffId) {
            fetchCertifications();
        }
    }, [isOpen, staffId]);

    const fetchCertifications = async () => {
        try {
            setLoading(true);
            const primaryResponse = await fetch(
                `/api/staff/${staffId}/certifications?active_only=true`
            );

            if (primaryResponse.ok) {
                const primaryData = (await primaryResponse.json()) as CertificationsApiResponse;
                if (primaryData.success) {
                    const normalized = normalizeCertifications(primaryData.data);
                    if (normalized.length > 0) {
                        setCertifications(normalized);
                        return;
                    }
                }
            }

            const fallbackResponse = await fetch(`/api/staff/${staffId}/certifications/photos`);
            if (!fallbackResponse.ok) {
                setCertifications([]);
                return;
            }

            const fallbackData = (await fallbackResponse.json()) as CertificationsApiResponse;
            if (fallbackData.success) {
                setCertifications(normalizeCertifications(fallbackData.data));
            } else {
                setCertifications([]);
            }
        } catch (error) {
            logger.error('Error fetching certifications:', { error: error });
            setCertifications([]);
        } finally {
            setLoading(false);
        }
    };

    const openPhotoViewer = (certId: number, photoIndex: number) => {
        setSelectedCertId(certId);
        setSelectedPhotoIndex(photoIndex);
    };

    const closePhotoViewer = () => {
        setSelectedCertId(null);
        setSelectedPhotoIndex(null);
    };

    const navigatePhoto = (direction: 'prev' | 'next') => {
        if (selectedCertId === null || selectedPhotoIndex === null) return;

        const cert = certifications.find((c) => c.id === selectedCertId);
        if (!cert) return;

        const newIndex =
            direction === 'prev'
                ? (selectedPhotoIndex - 1 + cert.photos.length) % cert.photos.length
                : (selectedPhotoIndex + 1) % cert.photos.length;

        setSelectedPhotoIndex(newIndex);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (selectedPhotoIndex !== null) {
                if (e.key === 'ArrowLeft') navigatePhoto('prev');
                if (e.key === 'ArrowRight') navigatePhoto('next');
                if (e.key === 'Escape') closePhotoViewer();
            } else if (isOpen && e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedPhotoIndex, isOpen]);

    if (!isOpen) return null;

    const currentCert = certifications.find((c) => c.id === selectedCertId);
    const currentPhoto =
        currentCert && selectedPhotoIndex !== null ? currentCert.photos[selectedPhotoIndex] : null;

    return (
        <>
            {/* Main Modal */}
            <div className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <div className="relative w-full max-w-4xl max-h-[90vh] bg-card rounded-2xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="sticky top-0 z-10 bg-card border-b border-transparent px-6 py-4 flex items-center justify-between">
                        <h2 className="text-2xl font-semibold text-card-foreground">
                            Certifications - {staffName}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-accent rounded-lg transition-colors"
                            aria-label="Close"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="overflow-y-auto max-h-[calc(90vh-80px)] p-6">
                        {loading ? (
                            <div className="space-y-6 py-3" aria-live="polite" aria-busy="true">
                                {Array.from({ length: 2 }).map((_, idx) => (
                                    <div
                                        key={idx}
                                        className="bg-background border border-border rounded-xl p-6 space-y-4 animate-pulse"
                                    >
                                        <div className="space-y-2">
                                            <div className="h-6 w-52 rounded bg-muted/60" />
                                            <div className="h-4 w-32 rounded bg-muted/40" />
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                            {Array.from({ length: 4 }).map((__, imageIdx) => (
                                                <div
                                                    key={`${idx}-${imageIdx}`}
                                                    className="aspect-[3/4] rounded-lg bg-muted/50"
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : certifications.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-muted-foreground">
                                    No certifications available at this time.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {certifications.map((cert) => (
                                    <div
                                        key={cert.id}
                                        className="bg-background border border-border rounded-xl p-6 space-y-4"
                                    >
                                        <div>
                                            <h3 className="text-xl font-semibold text-foreground">
                                                {cert.name}
                                            </h3>
                                            {cert.institution && (
                                                <p className="text-muted-foreground mt-1">
                                                    {cert.institution}
                                                </p>
                                            )}
                                            {cert.year && (
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    Year: {cert.year}
                                                </p>
                                            )}
                                        </div>

                                        {cert.photos.length > 0 && (
                                            <div>
                                                <h4 className="text-sm font-medium text-foreground mb-3">
                                                    Certificate Documents
                                                </h4>
                                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                                    {cert.photos.map((photo, index) => (
                                                        <button
                                                            key={photo.id}
                                                            onClick={() =>
                                                                openPhotoViewer(cert.id, index)
                                                            }
                                                            className="group relative aspect-[3/4] rounded-lg overflow-hidden border-2 border-border hover:border-primary transition-all duration-200 hover:shadow-lg"
                                                        >
                                                            <Image
                                                                src={photo.url}
                                                                alt={photo.alt_text || cert.name}
                                                                width={300}
                                                                height={400}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                                            />
                                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
                                                                <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-sm font-medium">
                                                                    View
                                                                </span>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Photo Viewer Modal */}
            {currentPhoto && (
                <div className="fixed inset-0 z-[10020] flex items-center justify-center bg-black/90 backdrop-blur-md">
                    <button
                        onClick={closePhotoViewer}
                        className="absolute top-4 right-4 p-2 text-white hover:bg-white/10 rounded-lg transition-colors"
                        aria-label="Close viewer"
                    >
                        <X className="w-8 h-8" />
                    </button>

                    {currentCert && currentCert.photos.length > 1 && (
                        <>
                            <button
                                onClick={() => navigatePhoto('prev')}
                                className="absolute left-4 p-3 text-white hover:bg-white/10 rounded-lg transition-colors"
                                aria-label="Previous photo"
                            >
                                <ChevronLeft className="w-8 h-8" />
                            </button>
                            <button
                                onClick={() => navigatePhoto('next')}
                                className="absolute right-4 p-3 text-white hover:bg-white/10 rounded-lg transition-colors"
                                aria-label="Next photo"
                            >
                                <ChevronRight className="w-8 h-8" />
                            </button>
                        </>
                    )}

                    <div className="max-w-6xl max-h-[90vh] p-4">
                        <Image
                            src={currentPhoto.url}
                            alt={currentPhoto.alt_text || currentCert?.name || 'Certificate photo'}
                            width={800}
                            height={600}
                            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                        />
                        {currentCert && (
                            <div className="text-center mt-4 text-white">
                                <p className="text-lg font-medium">{currentCert.name}</p>
                                {currentCert.photos.length > 1 && selectedPhotoIndex !== null && (
                                    <p className="text-sm text-white/70 mt-1">
                                        {selectedPhotoIndex + 1} / {currentCert.photos.length}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};
