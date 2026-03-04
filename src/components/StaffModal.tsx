import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
    X,
    Award,
    Clock,
    Star,
    Shield,
    Sparkles,
    Briefcase,
    Trophy,
    Users,
    BadgeCheck,
    type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { RotatingImages } from './RotatingImages';
import { CertificationsModal } from './CertificationsModal';
import { SharedElement } from './motion/SharedElement';

export interface StaffCertification {
    name: string;
    year?: number;
    institution?: string;
}

export interface StaffMember {
    name: string;
    role: string;
    image?: string;
    bio?: string;
    isArturSliwinski?: boolean;
    id?: number;
    slug?: string;
    yearsOfExperience?: number;
    patientAssessment?: string;
    topSkills?: string;
    patientStyle?: string;
    specializations?: string[];
    groupsClubs?: string[];
    bestProcedures?: string[];
    certificationsList?: StaffCertification[];
    specializedRoles?: string[];
    notableAchievements?: string[];
    languages?: string[];
    stats?: {
        totalSurgeries?: number;
        happyPatientsPercent?: number;
    };
}

interface StaffModalProps {
    selectedItem: StaffMember | null;
    onClose: () => void;
}

interface DescPhoto {
    order_index: number;
    url: string;
}

const fadeInUp: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: (i: number) => ({
        opacity: 1,
        y: 0,
        transition: { delay: 0.08 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
    }),
};

const GlassCard = ({
    children,
    className = '',
    delay = 0,
}: {
    children: React.ReactNode;
    className?: string;
    delay?: number;
}) => (
    <motion.div
        className={`relative group ${className}`}
        custom={delay}
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
    >
        <div
            className="absolute inset-0 rounded-2xl p-px"
            style={{
                background:
                    'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.08) 50%, rgba(206, 162, 119, 0.2) 100%)',
            }}
        />
        <div
            className="relative rounded-2xl overflow-hidden"
            style={{
                background:
                    'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.1) 100%)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 4px 24px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
        >
            <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.15) 0%, transparent 50%)',
                }}
            />
            <div className="relative z-10">{children}</div>
        </div>
    </motion.div>
);

const SectionLabel = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => (
    <div className="flex items-center gap-2.5 mb-4">
        <div
            className="flex items-center justify-center w-8 h-8 rounded-xl"
            style={{
                background:
                    'linear-gradient(135deg, rgba(206, 162, 119, 0.2) 0%, rgba(206, 162, 119, 0.08) 100%)',
                border: '1px solid rgba(206, 162, 119, 0.15)',
            }}
        >
            <Icon className="w-4 h-4" style={{ color: '#cea277' }} />
        </div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-foreground/60">
            {label}
        </h4>
    </div>
);

export const StaffModal = ({ selectedItem, onClose }: StaffModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
    const [showCertifications, setShowCertifications] = useState(false);
    const [rotatingImages, setRotatingImages] = useState<string[]>([]);
    const staffLayoutKey =
        selectedItem?.slug ||
        selectedItem?.id?.toString() ||
        selectedItem?.name?.toLowerCase().replace(/\s+/g, '-') ||
        'staff';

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
            } catch {
                /* silently fail for non-critical media */
            }
        };
        loadRotatingImages();
    }, [selectedItem?.id]);

    const handleEsc = useCallback(
        (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !showCertifications) onClose();
        },
        [onClose, showCertifications]
    );

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!selectedItem) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleEsc);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleEsc);
        };
    }, [selectedItem, handleEsc]);

    if (!selectedItem || !mounted) return null;

    const normalizeList = (items?: string[]) =>
        (items ?? []).map((item) => item?.trim()).filter((item): item is string => Boolean(item));

    const specializations = normalizeList(selectedItem.specializations);
    const groupsClubs = normalizeList(selectedItem.groupsClubs);
    const bestProcedures = normalizeList(selectedItem.bestProcedures);
    const specializedRoles = normalizeList(selectedItem.specializedRoles);
    const languages = normalizeList(selectedItem.languages);
    const notableAchievements = normalizeList(selectedItem.notableAchievements);
    const topSkills = selectedItem.topSkills?.trim();
    const patientStyle = selectedItem.patientStyle?.trim();
    const totalSurgeries = selectedItem.stats?.totalSurgeries;
    const happyPatientsPercent = selectedItem.stats?.happyPatientsPercent;
    const certifications = (selectedItem.certificationsList ?? []).filter((cert) =>
        Boolean(cert.name?.trim() || cert.institution?.trim() || cert.year)
    );

    const hasExtendedProfile =
        selectedItem.yearsOfExperience ||
        selectedItem.patientAssessment ||
        topSkills ||
        patientStyle ||
        groupsClubs.length > 0 ||
        bestProcedures.length > 0 ||
        totalSurgeries ||
        happyPatientsPercent !== undefined ||
        specializations.length > 0 ||
        certifications.length > 0 ||
        specializedRoles.length > 0 ||
        notableAchievements.length > 0;

    return createPortal(
        <AnimatePresence>
            <motion.div
                key={`staff-modal-overlay-${selectedItem.id ?? selectedItem.name}`}
                data-bp="team-modal"
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 ${
                    showCertifications ? 'pointer-events-none' : ''
                }`}
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
            >
                {/* Backdrop with gradient overlay */}
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 30%, rgba(45, 32, 44, 0.85) 0%, rgba(0, 0, 0, 0.75) 100%)',
                        backdropFilter: 'blur(8px)',
                    }}
                />

                {/* Modal container */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: 30 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: 30 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative w-full max-w-6xl max-h-[95vh] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] flex flex-col transition-all duration-200 ${
                        showCertifications ? 'opacity-35 blur-[1px]' : 'opacity-100 blur-0'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow:
                            '0 50px 100px -20px rgba(0,0,0,0.5), 0 30px 60px -15px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
                    }}
                >
                    {/* Outer gradient border frame */}
                    <div
                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] p-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 30%, rgba(206, 162, 119, 0.35) 70%, rgba(255,255,255,0.2) 100%)',
                        }}
                    />

                    {/* Main glass background */}
                    <div
                        className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col h-full bg-white/95 dark:bg-[#1a1120]/95"
                        style={{
                            backdropFilter: 'blur(40px)',
                        }}
                    >
                        {/* Ambient radial highlights */}
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 20% 0%, rgba(206, 162, 119, 0.06) 0%, transparent 50%), radial-gradient(ellipse at 80% 100%, rgba(139, 92, 246, 0.04) 0%, transparent 40%)',
                            }}
                        />

                        {/* Close button */}
                        <motion.button
                            onClick={onClose}
                            className="absolute top-5 right-5 sm:top-7 sm:right-7 z-30 flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 border"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
                                backdropFilter: 'blur(12px)',
                                borderColor: 'rgba(255,255,255,0.15)',
                            }}
                            whileHover={{
                                scale: 1.1,
                                backgroundColor: 'rgba(206, 162, 119, 0.2)',
                            }}
                            whileTap={{ scale: 0.95 }}
                            aria-label={t('buttons.close', 'Close')}
                        >
                            <X size={18} className="text-foreground/70" />
                        </motion.button>

                        {/* Scrollable content */}
                        <div className="overflow-y-auto flex-1 overscroll-contain">
                            {/* Hero section: Image + Identity */}
                            <div className="flex flex-col lg:flex-row">
                                {/* Image column */}
                                {(rotatingImages.length > 0 || selectedItem.image) && (
                                    <div className="relative lg:w-[42%] xl:w-[40%] flex-shrink-0">
                                        <div className="relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[500px]">
                                            {rotatingImages.length > 0 ? (
                                                <SharedElement
                                                    layoutId={`staff-image-${staffLayoutKey}`}
                                                    className="w-full h-full"
                                                >
                                                    <RotatingImages
                                                        images={rotatingImages}
                                                        alt={selectedItem.name}
                                                        interval={4000}
                                                        className="object-cover"
                                                    />
                                                </SharedElement>
                                            ) : selectedItem.image ? (
                                                <SharedElement
                                                    layoutId={`staff-image-${staffLayoutKey}`}
                                                    className="w-full h-full"
                                                >
                                                    <Image
                                                        src={selectedItem.image}
                                                        alt={selectedItem.name}
                                                        className="object-cover"
                                                        fill
                                                        sizes="(max-width: 1024px) 100vw, 42vw"
                                                        style={{ objectPosition: '50% 15%' }}
                                                        unoptimized
                                                    />
                                                </SharedElement>
                                            ) : null}

                                            {/* Gradient overlays for text readability */}
                                            <div
                                                className="absolute inset-x-0 bottom-0 h-2/3 pointer-events-none lg:hidden"
                                                style={{
                                                    background:
                                                        'linear-gradient(to top, rgba(26, 17, 32, 0.9) 0%, rgba(26, 17, 32, 0.5) 40%, transparent 100%)',
                                                }}
                                            />
                                            <div
                                                className="absolute inset-y-0 right-0 w-1/3 pointer-events-none hidden lg:block"
                                                style={{
                                                    background:
                                                        'linear-gradient(to left, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 100%)',
                                                }}
                                            />
                                            <div
                                                className="absolute inset-y-0 right-0 w-1/3 pointer-events-none hidden dark:lg:block"
                                                style={{
                                                    background:
                                                        'linear-gradient(to left, rgba(26, 17, 32, 0.95) 0%, rgba(26, 17, 32, 0) 100%)',
                                                }}
                                            />

                                            {/* Mobile identity overlay */}
                                            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 lg:hidden z-10">
                                                <motion.div
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{
                                                        delay: 0.2,
                                                        duration: 0.6,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                >
                                                    {selectedItem.yearsOfExperience && (
                                                        <div
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mb-3 text-xs font-medium tracking-wide"
                                                            style={{
                                                                background:
                                                                    'rgba(206, 162, 119, 0.2)',
                                                                border: '1px solid rgba(206, 162, 119, 0.3)',
                                                                color: '#cea277',
                                                            }}
                                                        >
                                                            <Clock className="w-3 h-3" />
                                                            {selectedItem.yearsOfExperience}+{' '}
                                                            {t(
                                                                'staff.modal.yearsExperience',
                                                                'Years Experience'
                                                            )}
                                                        </div>
                                                    )}
                                                    <h2
                                                        className="font-script text-2xl sm:text-3xl font-semibold leading-tight mb-1.5"
                                                        style={{
                                                            color: '#fff',
                                                            textShadow:
                                                                '0 2px 12px rgba(0,0,0,0.3)',
                                                        }}
                                                    >
                                                        {selectedItem.name}
                                                    </h2>
                                                    <p
                                                        className="font-script-italic text-base sm:text-lg leading-snug"
                                                        style={{
                                                            color: '#cea277',
                                                            textShadow: '0 1px 8px rgba(0,0,0,0.2)',
                                                        }}
                                                    >
                                                        {selectedItem.role}
                                                    </p>
                                                </motion.div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Content column */}
                                <div
                                    className={`flex-1 p-6 sm:p-8 lg:p-10 xl:p-12 ${
                                        rotatingImages.length > 0 || selectedItem.image
                                            ? ''
                                            : 'lg:max-w-4xl lg:mx-auto'
                                    }`}
                                >
                                    {/* Desktop identity (hidden on mobile when image present) */}
                                    <motion.div
                                        className={`${
                                            rotatingImages.length > 0 || selectedItem.image
                                                ? 'hidden lg:block'
                                                : ''
                                        } mb-8`}
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            delay: 0.15,
                                            duration: 0.5,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    >
                                        {selectedItem.yearsOfExperience && (
                                            <div
                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full mb-4 text-xs font-medium tracking-wide"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(206, 162, 119, 0.15) 0%, rgba(206, 162, 119, 0.05) 100%)',
                                                    border: '1px solid rgba(206, 162, 119, 0.2)',
                                                    color: '#cea277',
                                                }}
                                            >
                                                <Clock className="w-3.5 h-3.5" />
                                                {selectedItem.yearsOfExperience}+{' '}
                                                {t(
                                                    'staff.modal.yearsExperience',
                                                    'Years Experience'
                                                )}
                                            </div>
                                        )}
                                        <h2 className="font-script text-2xl sm:text-3xl xl:text-4xl font-semibold leading-tight mb-2 text-foreground pr-12">
                                            {selectedItem.name}
                                        </h2>
                                        <p className="font-script-italic text-lg xl:text-xl leading-snug text-primary mb-5">
                                            {selectedItem.role}
                                        </p>
                                        <div
                                            className="h-px w-16"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, rgba(206, 162, 119, 0.5) 0%, transparent 100%)',
                                            }}
                                        />
                                    </motion.div>

                                    {/* Bio section */}
                                    {selectedItem.bio && (
                                        <motion.div
                                            className="mb-8"
                                            custom={2}
                                            variants={fadeInUp}
                                            initial="hidden"
                                            animate="visible"
                                        >
                                            <div className="text-foreground/80 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                                                {selectedItem.bio}
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* Info grid */}
                                    {hasExtendedProfile && (
                                        <div className="space-y-5">
                                            {/* Specializations */}
                                            {specializations.length > 0 && (
                                                <GlassCard delay={3}>
                                                    <div className="p-5">
                                                        <SectionLabel
                                                            icon={Sparkles}
                                                            label={t(
                                                                'staff.modal.specializations',
                                                                'Specializations'
                                                            )}
                                                        />
                                                        <div className="flex flex-wrap gap-2">
                                                            {specializations.map((spec, index) => (
                                                                <span
                                                                    key={`specialization-${spec}-${index}`}
                                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium tracking-wide text-foreground/80"
                                                                    style={{
                                                                        background:
                                                                            'linear-gradient(135deg, rgba(206, 162, 119, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
                                                                        border: '1px solid rgba(206, 162, 119, 0.12)',
                                                                    }}
                                                                >
                                                                    <Star className="w-3 h-3 text-primary/50 flex-shrink-0" />
                                                                    {spec}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {(topSkills || patientStyle) && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                                    {topSkills && (
                                                        <GlassCard delay={4}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={Star}
                                                                    label={t(
                                                                        'staff.modal.topSkills',
                                                                        'Top Skills'
                                                                    )}
                                                                />
                                                                <p className="text-sm leading-relaxed text-foreground/75">
                                                                    {topSkills}
                                                                </p>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                    {patientStyle && (
                                                        <GlassCard delay={5}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={Users}
                                                                    label={t(
                                                                        'staff.modal.patientStyle',
                                                                        'Patient Style'
                                                                    )}
                                                                />
                                                                <p className="text-sm leading-relaxed text-foreground/75">
                                                                    {patientStyle}
                                                                </p>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                </div>
                                            )}

                                            {(groupsClubs.length > 0 ||
                                                bestProcedures.length > 0) && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                                    {groupsClubs.length > 0 && (
                                                        <GlassCard delay={6}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={BadgeCheck}
                                                                    label={t(
                                                                        'staff.modal.groupsClubs',
                                                                        'Groups & Clubs'
                                                                    )}
                                                                />
                                                                <div className="flex flex-wrap gap-2">
                                                                    {groupsClubs.map(
                                                                        (group, index) => (
                                                                            <span
                                                                                key={`group-${group}-${index}`}
                                                                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-foreground/70"
                                                                                style={{
                                                                                    background:
                                                                                        'rgba(139, 92, 246, 0.06)',
                                                                                    border: '1px solid rgba(139, 92, 246, 0.1)',
                                                                                }}
                                                                            >
                                                                                {group}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                    {bestProcedures.length > 0 && (
                                                        <GlassCard delay={7}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={Briefcase}
                                                                    label={t(
                                                                        'staff.modal.bestProcedures',
                                                                        'Best Procedures'
                                                                    )}
                                                                />
                                                                <ul className="space-y-2">
                                                                    {bestProcedures.map(
                                                                        (procedure, index) => (
                                                                            <li
                                                                                key={`best-procedure-${procedure}-${index}`}
                                                                                className="flex items-start gap-2.5 text-sm text-foreground/75"
                                                                            >
                                                                                <div
                                                                                    className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                                                                                    style={{
                                                                                        background:
                                                                                            'linear-gradient(135deg, #cea277 0%, rgba(206, 162, 119, 0.4) 100%)',
                                                                                    }}
                                                                                />
                                                                                {procedure}
                                                                            </li>
                                                                        )
                                                                    )}
                                                                </ul>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                </div>
                                            )}

                                            {(totalSurgeries ||
                                                happyPatientsPercent !== undefined) && (
                                                <GlassCard delay={8}>
                                                    <div className="p-5">
                                                        <SectionLabel
                                                            icon={Trophy}
                                                            label={t('staff.modal.stats', 'Stats')}
                                                        />
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                            {totalSurgeries && (
                                                                <div
                                                                    className="rounded-xl p-3"
                                                                    style={{
                                                                        background:
                                                                            'rgba(206, 162, 119, 0.06)',
                                                                        border: '1px solid rgba(206, 162, 119, 0.1)',
                                                                    }}
                                                                >
                                                                    <p className="text-xs uppercase tracking-[0.1em] text-foreground/55 mb-1">
                                                                        {t(
                                                                            'staff.modal.totalSurgeries',
                                                                            'Surgeries'
                                                                        )}
                                                                    </p>
                                                                    <p className="text-lg font-semibold text-foreground/85">
                                                                        {totalSurgeries.toLocaleString()}
                                                                        +
                                                                    </p>
                                                                </div>
                                                            )}
                                                            {happyPatientsPercent !== undefined && (
                                                                <div
                                                                    className="rounded-xl p-3"
                                                                    style={{
                                                                        background:
                                                                            'rgba(139, 92, 246, 0.06)',
                                                                        border: '1px solid rgba(139, 92, 246, 0.1)',
                                                                    }}
                                                                >
                                                                    <p className="text-xs uppercase tracking-[0.1em] text-foreground/55 mb-1">
                                                                        {t(
                                                                            'staff.modal.happyPatients',
                                                                            'Happy Patients'
                                                                        )}
                                                                    </p>
                                                                    <p className="text-lg font-semibold text-foreground/85">
                                                                        {happyPatientsPercent}%
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {/* Patient Assessment */}
                                            {selectedItem.patientAssessment && (
                                                <GlassCard delay={9}>
                                                    <div className="p-5">
                                                        <SectionLabel
                                                            icon={Users}
                                                            label={t(
                                                                'staff.modal.patientAssessment',
                                                                'Patient Assessment'
                                                            )}
                                                        />
                                                        <p className="text-sm leading-relaxed text-foreground/75">
                                                            {selectedItem.patientAssessment}
                                                        </p>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {/* Two-column: Specialized Roles + Languages */}
                                            {(specializedRoles.length > 0 ||
                                                languages.length > 0) && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                                    {specializedRoles.length > 0 && (
                                                        <GlassCard delay={10}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={Briefcase}
                                                                    label={t(
                                                                        'staff.modal.specializedRoles',
                                                                        'Specialized Roles'
                                                                    )}
                                                                />
                                                                <ul className="space-y-2">
                                                                    {specializedRoles.map(
                                                                        (role, index) => (
                                                                            <li
                                                                                key={`role-${role}-${index}`}
                                                                                className="flex items-start gap-2.5 text-sm text-foreground/75"
                                                                            >
                                                                                <div
                                                                                    className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                                                                                    style={{
                                                                                        background:
                                                                                            'linear-gradient(135deg, #cea277 0%, rgba(206, 162, 119, 0.4) 100%)',
                                                                                    }}
                                                                                />
                                                                                {role}
                                                                            </li>
                                                                        )
                                                                    )}
                                                                </ul>
                                                            </div>
                                                        </GlassCard>
                                                    )}

                                                    {languages.length > 0 && (
                                                        <GlassCard delay={11}>
                                                            <div className="p-5">
                                                                <SectionLabel
                                                                    icon={BadgeCheck}
                                                                    label={t(
                                                                        'staff.modal.languages',
                                                                        'Languages'
                                                                    )}
                                                                />
                                                                <div className="flex flex-wrap gap-2">
                                                                    {languages.map(
                                                                        (lang, index) => (
                                                                            <span
                                                                                key={`language-${lang}-${index}`}
                                                                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-foreground/70"
                                                                                style={{
                                                                                    background:
                                                                                        'rgba(139, 92, 246, 0.06)',
                                                                                    border: '1px solid rgba(139, 92, 246, 0.1)',
                                                                                }}
                                                                            >
                                                                                {lang}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                </div>
                                            )}

                                            {/* Certifications list */}
                                            {certifications.length > 0 && (
                                                <GlassCard delay={12}>
                                                    <div className="p-5">
                                                        <SectionLabel
                                                            icon={Shield}
                                                            label={t(
                                                                'staff.modal.certifications',
                                                                'Certifications & Credentials'
                                                            )}
                                                        />
                                                        <div className="space-y-3">
                                                            {certifications.map((cert, index) => (
                                                                <div
                                                                    key={`cert-${cert.name}-${cert.year ?? 'na'}-${cert.institution ?? 'na'}-${index}`}
                                                                    className="flex items-start gap-3 p-3 rounded-xl"
                                                                    style={{
                                                                        background:
                                                                            'rgba(206, 162, 119, 0.04)',
                                                                        border: '1px solid rgba(206, 162, 119, 0.08)',
                                                                    }}
                                                                >
                                                                    <Award
                                                                        className="w-4 h-4 mt-0.5 flex-shrink-0"
                                                                        style={{
                                                                            color: '#cea277',
                                                                        }}
                                                                    />
                                                                    <div>
                                                                        <p className="text-sm font-medium text-foreground/85">
                                                                            {cert.name}
                                                                        </p>
                                                                        {(cert.year ||
                                                                            cert.institution) && (
                                                                            <p className="text-xs text-foreground/50 mt-0.5">
                                                                                {[
                                                                                    cert.institution,
                                                                                    cert.year,
                                                                                ]
                                                                                    .filter(Boolean)
                                                                                    .join(' · ')}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {/* Notable Achievements */}
                                            {notableAchievements.length > 0 && (
                                                <GlassCard delay={13}>
                                                    <div className="p-5">
                                                        <SectionLabel
                                                            icon={Trophy}
                                                            label={t(
                                                                'staff.modal.achievements',
                                                                'Notable Achievements'
                                                            )}
                                                        />
                                                        <div className="space-y-2.5">
                                                            {notableAchievements.map(
                                                                (achievement, index) => (
                                                                    <div
                                                                        key={`achievement-${achievement}-${index}`}
                                                                        className="flex items-start gap-3 text-sm text-foreground/75"
                                                                    >
                                                                        <div
                                                                            className="flex items-center justify-center w-5 h-5 rounded-md mt-0.5 flex-shrink-0"
                                                                            style={{
                                                                                background:
                                                                                    'linear-gradient(135deg, rgba(206, 162, 119, 0.15) 0%, rgba(139, 92, 246, 0.1) 100%)',
                                                                            }}
                                                                        >
                                                                            <Sparkles
                                                                                className="w-3 h-3"
                                                                                style={{
                                                                                    color: '#cea277',
                                                                                }}
                                                                            />
                                                                        </div>
                                                                        {achievement}
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                </GlassCard>
                                            )}
                                        </div>
                                    )}

                                    {/* Action bar */}
                                    <motion.div
                                        className="mt-8 pt-6 flex flex-wrap items-center gap-3"
                                        style={{
                                            borderTop: '1px solid rgba(206, 162, 119, 0.1)',
                                        }}
                                        custom={14}
                                        variants={fadeInUp}
                                        initial="hidden"
                                        animate="visible"
                                    >
                                        {selectedItem.id && (
                                            <button
                                                onClick={() => setShowCertifications(true)}
                                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 hover:scale-[1.02]"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(206, 162, 119, 0.15) 0%, rgba(206, 162, 119, 0.08) 100%)',
                                                    border: '1px solid rgba(206, 162, 119, 0.2)',
                                                    color: '#cea277',
                                                }}
                                            >
                                                <Award className="w-4 h-4" />
                                                {t(
                                                    'staff.viewCertifications',
                                                    'View Certifications'
                                                )}
                                            </button>
                                        )}
                                        <button
                                            onClick={onClose}
                                            className="inline-flex items-center px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 hover:scale-[1.02] ml-auto text-white"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(206, 162, 119, 0.85) 0%, rgba(180, 130, 90, 0.9) 100%)',
                                                boxShadow: '0 4px 16px rgba(206, 162, 119, 0.25)',
                                            }}
                                        >
                                            {t('buttons.close', 'Close')}
                                        </button>
                                    </motion.div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>

            {selectedItem.id && (
                <CertificationsModal
                    key={`staff-modal-certifications-${selectedItem.id}`}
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
