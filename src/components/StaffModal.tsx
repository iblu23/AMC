import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RotatingImages } from './RotatingImages';
import { CertificationsModal } from './CertificationsModal';

export interface StaffMember {
    name: string;
    role: string;
    image?: string;
    bio?: string;
    isArturSliwinski?: boolean;
    id?: number;
}

interface StaffModalProps {
    selectedItem: StaffMember | null;
    onClose: () => void;
}

interface DescPhoto {
    order_index: number;
    url: string;
}

export const StaffModal = ({ selectedItem, onClose }: StaffModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
    const [showCertifications, setShowCertifications] = useState(false);
    const [rotatingImages, setRotatingImages] = useState<string[]>([]);

    // Load rotating images from profiles_media (desc photos) if staff has ID
    useEffect(() => {
        const loadRotatingImages = async () => {
            if (!selectedItem?.id) return;

            try {
                const response = await fetch(`/api/profiles-media/staff/${selectedItem.id}`);
                const data = await response.json();

                if (data.success && data.data?.descPhotos) {
                    const imageUrls = (data.data.descPhotos as DescPhoto[])
                        .sort((a, b) => a.order_index - b.order_index)
                        .map((photo) => photo.url);
                    setRotatingImages(imageUrls);
                }
            } catch (error) {
                console.error('Failed to load rotating images:', error);
            }
        };

        loadRotatingImages();
    }, [selectedItem?.id]);

    useEffect(() => {
        setMounted(true);
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!selectedItem || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <div
                data-bp="team-modal"
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-5xl md:min-h-[60vh] max-h-[95vh] overflow-y-auto bg-white dark:bg-[#201526] rounded-[2.5rem] border border-primary/20 flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-primary/20 text-primary transition-colors border border-primary/10"
                    >
                        <X size={24} />
                    </button>

                    <div className="p-6 sm:p-10">
                        <h2 className="font-script text-2xl sm:text-3xl font-semibold mb-4 text-slate-900 dark:text-white leading-tight pr-12">
                            {selectedItem.name}
                        </h2>

                        <h3 className="font-script-italic text-xl sm:text-2xl font-medium mb-6 text-primary leading-tight">
                            {selectedItem.role}
                        </h3>

                        <div className="h-1 w-20 bg-primary/40 rounded-full mb-6" />

                        {rotatingImages.length > 0 ? (
                            <div className="mb-6 rounded-3xl overflow-hidden border border-primary/10 w-full max-w-2xl mx-auto bg-slate-100 dark:bg-slate-800">
                                <div className="aspect-[4/3] relative">
                                    <RotatingImages
                                        images={rotatingImages}
                                        alt={selectedItem.name}
                                        interval={3000}
                                        className="object-cover"
                                    />
                                </div>
                            </div>
                        ) : selectedItem.image ? (
                            <div className="mb-6 rounded-3xl overflow-hidden border border-primary/10 w-full max-w-2xl mx-auto">
                                <div className="aspect-[4/3] relative">
                                    <img
                                        src={selectedItem.image}
                                        alt={selectedItem.name}
                                        className="w-full h-full object-cover absolute inset-0"
                                        width={800}
                                        height={600}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </div>
                            </div>
                        ) : null}

                        <div className="prose prose-lg prose-slate dark:prose-invert max-w-none">
                            <div className="space-y-4 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line text-base sm:text-lg">
                                {selectedItem.bio}
                            </div>
                        </div>

                        <div className="mt-8 flex justify-between items-center gap-4">
                            {selectedItem.id && (
                                <button
                                    onClick={() => setShowCertifications(true)}
                                    className="flex items-center gap-2 px-6 py-3 bg-accent/80 text-accent-foreground rounded-full font-normal hover:bg-accent transition-all border border-accent/10"
                                >
                                    <Award className="w-5 h-5" />
                                    {t('staff.viewCertifications', 'View Certifications')}
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className="px-8 py-3 bg-primary/80 text-white rounded-full font-normal hover:bg-primary transition-all border border-primary/10 ml-auto"
                            >
                                {t('buttons.close')}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Certifications Modal */}
            {selectedItem.id && (
                <CertificationsModal
                    staffId={selectedItem.id}
                    staffName={selectedItem.name}
                    isOpen={showCertifications}
                    onClose={() => setShowCertifications(false)}
                />
            )}
        </AnimatePresence>,
        document.body
    );
};
