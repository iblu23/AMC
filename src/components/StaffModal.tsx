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
import SmartImage from '@/components/images/SmartImage';
import { RotatingImages } from './RotatingImages';
import { CertificationsModal } from './CertificationsModal';
import { SharedElement } from './motion/SharedElement';

// ─── Palette ───────────────────────────────────────────────────────────────
// light-muted-pink : #ae919d  rgb(174, 145, 157)  — primary accent
// soft-rose        : #977c89  rgb(151, 124, 137)  — primary interactive
// dusty-mauve      : #866877  rgb(134, 104, 119)  — secondary accent
// grayish-pink     : #8f7481  rgb(143, 116, 129)  — secondary highlight
// medium-plum      : #5b3b4a  rgb( 91,  59,  74)  — key typography
// deep-plum        : #3f212e  rgb( 63,  33,  46)  — headings
// warm-beige-bg    : rgba(245, 240, 237, …)       — modal background
// ───────────────────────────────────────────────────────────────────────────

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
    hidden: { opacity: 0, y: 18 },
    visible: (i: number) => ({
        opacity: 1,
        y: 0,
        transition: { delay: 0.08 * i, duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
    }),
};

const modalSurface =
    'linear-gradient(155deg, rgba(255,255,252,0.96) 0%, rgba(248,244,239,0.94) 34%, rgba(242,236,230,0.95) 68%, rgba(250,247,243,0.96) 100%)';

const panelBorder =
    'linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(228,221,226,0.56) 26%, rgba(139,92,246,0.14) 54%, rgba(206,163,120,0.30) 82%, rgba(255,255,255,0.72) 100%)';

const panelSurface =
    'linear-gradient(160deg, rgba(255,255,255,0.84) 0%, rgba(248,244,239,0.78) 44%, rgba(241,235,228,0.76) 100%)';

const insetSurface =
    'linear-gradient(155deg, rgba(255,255,255,0.62) 0%, rgba(247,242,237,0.52) 100%)';

// ─── Glass card — warm beige frosted surface ────────────────────────────────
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
        className={`relative ${className}`}
        custom={delay}
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
    >
        {/* Gradient border shimmer */}
        <div
            className="absolute inset-0 rounded-2xl"
            style={{
                background: panelBorder,
                padding: '1px',
            }}
        />
        {/* Frosted inner surface */}
        <div
            className="relative rounded-2xl overflow-hidden"
            style={{
                background: panelSurface,
                backdropFilter: 'blur(18px) saturate(1.18)',
                border: '1px solid rgba(255,255,255,0.52)',
                boxShadow:
                    '0 20px 40px -28px rgba(63,33,46,0.22), inset 0 1px 0 rgba(255,255,255,0.82), inset 0 -1px 0 rgba(206,163,120,0.10)',
            }}
        >
            {/* Apex sheen */}
            <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 26% 0%, rgba(255,255,255,0.62) 0%, transparent 54%), radial-gradient(ellipse at 82% 100%, rgba(228,221,226,0.20) 0%, transparent 42%)',
                }}
            />
            <div className="relative z-10">{children}</div>
        </div>
    </motion.div>
);

// ─── Section label with icon ────────────────────────────────────────────────
const SectionLabel = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => (
    <div className="flex items-center gap-3 mb-5">
        <div
            className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0"
            style={{
                background:
                    'linear-gradient(135deg, rgba(174,145,157,0.22) 0%, rgba(134,104,119,0.12) 100%)',
                border: '1px solid rgba(151,124,137,0.28)',
            }}
        >
            <Icon className="w-4 h-4" style={{ color: '#866877' }} />
        </div>
        <h4 className="text-sm font-bold uppercase tracking-[0.20em]" style={{ color: '#3f212e' }}>
            {label}
        </h4>
    </div>
);

// ─── Main modal ─────────────────────────────────────────────────────────────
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
                transition={{ duration: 0.35 }}
            >
                {/* Backdrop — deep plum vignette */}
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 28%, rgba(63,33,46,0.84) 0%, rgba(18,8,14,0.92) 100%)',
                        backdropFilter: 'blur(10px)',
                    }}
                />
                {/* Ambient halos in backdrop */}
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 18% 18%, rgba(174,145,157,0.13) 0%, transparent 42%), radial-gradient(ellipse at 82% 80%, rgba(134,104,119,0.11) 0%, transparent 40%)',
                    }}
                />

                {/* ── Modal container ── */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.93, y: 28 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.93, y: 28 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-6xl max-h-[95vh] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] flex flex-col transition-all duration-200 opacity-100 blur-0"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow:
                            '0 64px 128px -24px rgba(63,33,46,0.58), 0 32px 64px -16px rgba(63,33,46,0.36), 0 0 0 1px rgba(174,145,157,0.22)',
                    }}
                >
                    {/* Layer 2: gradient border frame */}
                    <div
                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] p-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(228,221,226,0.66) 24%, rgba(139,92,246,0.16) 52%, rgba(206,163,120,0.36) 82%, rgba(255,255,255,0.72) 100%)',
                        }}
                    />

                    {/* Layer 3: main frosted glass panel — warm off-white beige */}
                    <div
                        className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col h-full"
                        style={{
                            background: modalSurface,
                            backdropFilter: 'blur(40px) saturate(1.2)',
                        }}
                    >
                        {/* Layer 4: inner warm luminance gradient */}
                        <div
                            className="absolute inset-0 pointer-events-none z-0"
                            style={{
                                background:
                                    'linear-gradient(160deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.18) 34%, rgba(228,221,226,0.14) 64%, rgba(245,237,228,0.34) 100%)',
                            }}
                        />
                        {/* Layer 5: radial highlights */}
                        <div
                            className="absolute inset-0 pointer-events-none z-0"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 28% 0%, rgba(255,255,255,0.78) 0%, transparent 46%), radial-gradient(ellipse at 78% 100%, rgba(206,163,120,0.12) 0%, transparent 42%), radial-gradient(ellipse at 84% 18%, rgba(228,221,226,0.22) 0%, transparent 34%)',
                            }}
                        />

                        {/* Decorative top golden bar */}
                        <div
                            className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none z-10"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.40) 12%, rgba(228,210,168,0.82) 40%, rgba(240,222,180,0.95) 50%, rgba(228,210,168,0.82) 60%, rgba(206,185,148,0.40) 88%, transparent 100%)',
                            }}
                        />

                        {/* Close button */}
                        <motion.button
                            onClick={onClose}
                            className="absolute top-5 right-5 sm:top-7 sm:right-7 z-30 flex items-center justify-center w-11 h-11 rounded-full transition-colors duration-300"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(174,145,157,0.20) 0%, rgba(134,104,119,0.12) 100%)',
                                backdropFilter: 'blur(12px)',
                                border: '1px solid rgba(174,145,157,0.34)',
                            }}
                            whileHover={{ scale: 1.08, transition: { duration: 0.2 } }}
                            whileTap={{ scale: 0.95 }}
                            aria-label={t('buttons.close', 'Close')}
                        >
                            <X size={18} style={{ color: '#5b3b4a' }} />
                        </motion.button>

                        {/* ── Scrollable content ── */}
                        <div className="overflow-y-auto flex-1 overscroll-contain relative z-20">
                            {/* ═══ HEADER ═══ */}
                            <motion.header
                                className="px-7 sm:px-10 xl:px-14 pt-10 sm:pt-12 pb-6 relative z-20"
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    delay: 0.14,
                                    duration: 0.55,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                            >
                                <h2
                                    className="staff-modal-heading-fixed text-4xl sm:text-5xl xl:text-6xl font-bold leading-tight tracking-tight pr-14"
                                    style={{
                                        color: '#3f212e',
                                        WebkitTextFillColor: '#3f212e',
                                        background: 'none',
                                        WebkitBackgroundClip: 'border-box',
                                        backgroundClip: 'border-box',
                                    }}
                                >
                                    {selectedItem.name}
                                </h2>
                                <p
                                    className="staff-modal-heading-fixed mt-2.5 text-xl sm:text-2xl xl:text-3xl font-light leading-snug tracking-wide"
                                    style={{
                                        color: '#3f212e',
                                        WebkitTextFillColor: '#3f212e',
                                        background: 'none',
                                        WebkitBackgroundClip: 'border-box',
                                        backgroundClip: 'border-box',
                                    }}
                                >
                                    {selectedItem.role}
                                </p>
                                {/* Golden ornamental divider */}
                                <div className="mt-7 flex items-center">
                                    <div
                                        className="h-px w-12"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.72) 100%)',
                                        }}
                                    />
                                    <div
                                        className="w-1.5 h-1.5 rounded-full mx-2.5 flex-shrink-0"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(240,222,180,0.95) 0%, rgba(206,185,148,0.70) 100%)',
                                            boxShadow: '0 0 7px rgba(228,210,168,0.65)',
                                        }}
                                    />
                                    <div
                                        className="h-px flex-1 max-w-[220px]"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, rgba(228,210,168,0.80) 0%, rgba(206,185,148,0.38) 55%, transparent 100%)',
                                        }}
                                    />
                                </div>
                            </motion.header>

                            {/* ═══ BODY: two-column layout ═══ */}
                            <div className="grid grid-cols-1 md:grid-cols-[34%_1fr] gap-6 md:gap-10 px-7 sm:px-10 xl:px-14 pb-6 relative">
                                {/* Vertical golden column divider — desktop only */}
                                <div
                                    className="absolute hidden md:block top-0 bottom-0 pointer-events-none"
                                    style={{
                                        left: 'calc(34% + 1.25rem)',
                                        width: '1px',
                                        background:
                                            'linear-gradient(180deg, transparent 0%, rgba(206,185,148,0.45) 12%, rgba(228,210,168,0.68) 35%, rgba(240,222,180,0.75) 50%, rgba(228,210,168,0.68) 65%, rgba(206,185,148,0.45) 88%, transparent 100%)',
                                    }}
                                />
                                {/* Left — photo + quick details */}
                                <div className="mb-4 md:mb-0">
                                    {(rotatingImages.length > 0 || selectedItem.image) && (
                                        <div
                                            className="relative aspect-[3/4] rounded-2xl overflow-hidden"
                                            style={{
                                                boxShadow:
                                                    '0 18px 44px rgba(63,33,46,0.20), 0 0 0 1px rgba(174,145,157,0.22)',
                                            }}
                                        >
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
                                                        fallbackSrc="/images/logo/logo.webp"
                                                    />
                                                </SharedElement>
                                            ) : selectedItem.image ? (
                                                <SharedElement
                                                    layoutId={`staff-image-${staffLayoutKey}`}
                                                    className="w-full h-full"
                                                >
                                                    <SmartImage
                                                        src={selectedItem.image}
                                                        fallbackSrc="/images/logo/logo.webp"
                                                        alt={selectedItem.name}
                                                        className="object-cover"
                                                        fill
                                                        sizes="(max-width: 768px) 100vw, 35vw"
                                                        style={{ objectPosition: '50% 15%' }}
                                                        criticalVisual
                                                    />
                                                </SharedElement>
                                            ) : null}
                                        </div>
                                    )}

                                    {/* Sub-photo quick-stats */}
                                    <div className="mt-5 space-y-3">
                                        {selectedItem.yearsOfExperience && (
                                            <div
                                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold tracking-wide"
                                                style={{
                                                    background: insetSurface,
                                                    border: '1px solid rgba(255,255,255,0.58)',
                                                    boxShadow:
                                                        'inset 0 1px 0 rgba(255,255,255,0.78), 0 10px 24px -18px rgba(63,33,46,0.22)',
                                                    color: '#3f212e',
                                                }}
                                            >
                                                <Clock
                                                    className="w-4 h-4"
                                                    style={{ color: '#866877' }}
                                                />
                                                {selectedItem.yearsOfExperience}+{' '}
                                                {t(
                                                    'staff.modal.yearsExperience',
                                                    'Years Experience'
                                                )}
                                            </div>
                                        )}
                                        {languages.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {languages.map((lang, index) => (
                                                    <span
                                                        key={`lang-badge-${lang}-${index}`}
                                                        className="px-3.5 py-1.5 rounded-lg text-sm font-medium"
                                                        style={{
                                                            background: insetSurface,
                                                            border: '1px solid rgba(255,255,255,0.54)',
                                                            color: '#3f212e',
                                                        }}
                                                    >
                                                        {lang}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Right — bio + extended profile */}
                                <div className="min-w-0">
                                    {selectedItem.bio && (
                                        <motion.div
                                            className="mb-9"
                                            custom={2}
                                            variants={fadeInUp}
                                            initial="hidden"
                                            animate="visible"
                                        >
                                            <div
                                                className="text-lg sm:text-xl leading-[1.85] sm:leading-[1.9] whitespace-pre-line"
                                                style={{ color: '#3f212e' }}
                                            >
                                                {selectedItem.bio}
                                            </div>
                                        </motion.div>
                                    )}

                                    {hasExtendedProfile && (
                                        <div className="space-y-5">
                                            {/* Specializations */}
                                            {specializations.length > 0 && (
                                                <GlassCard delay={3}>
                                                    <div className="p-6">
                                                        <SectionLabel
                                                            icon={Sparkles}
                                                            label={t(
                                                                'staff.modal.specializations',
                                                                'Specializations'
                                                            )}
                                                        />
                                                        <div className="flex flex-wrap gap-2.5">
                                                            {specializations.map((spec, index) => (
                                                                <span
                                                                    key={`specialization-${spec}-${index}`}
                                                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold tracking-wide"
                                                                    style={{
                                                                        background: insetSurface,
                                                                        border: '1px solid rgba(255,255,255,0.56)',
                                                                        color: '#3f212e',
                                                                    }}
                                                                >
                                                                    <Star
                                                                        className="w-3.5 h-3.5 flex-shrink-0"
                                                                        style={{ color: '#977c89' }}
                                                                    />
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
                                                            <div className="p-6">
                                                                <SectionLabel
                                                                    icon={Star}
                                                                    label={t(
                                                                        'staff.modal.topSkills',
                                                                        'Top Skills'
                                                                    )}
                                                                />
                                                                <p
                                                                    className="text-base leading-relaxed"
                                                                    style={{ color: '#3f212e' }}
                                                                >
                                                                    {topSkills}
                                                                </p>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                    {patientStyle && (
                                                        <GlassCard delay={5}>
                                                            <div className="p-6">
                                                                <SectionLabel
                                                                    icon={Users}
                                                                    label={t(
                                                                        'staff.modal.patientStyle',
                                                                        'Patient Style'
                                                                    )}
                                                                />
                                                                <p
                                                                    className="text-base leading-relaxed"
                                                                    style={{ color: '#3f212e' }}
                                                                >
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
                                                            <div className="p-6">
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
                                                                                className="px-3.5 py-2 rounded-lg text-sm font-medium"
                                                                                style={{
                                                                                    background:
                                                                                        insetSurface,
                                                                                    border: '1px solid rgba(255,255,255,0.54)',
                                                                                    color: '#3f212e',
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
                                                            <div className="p-6">
                                                                <SectionLabel
                                                                    icon={Briefcase}
                                                                    label={t(
                                                                        'staff.modal.bestProcedures',
                                                                        'Best Procedures'
                                                                    )}
                                                                />
                                                                <ul className="space-y-2.5">
                                                                    {bestProcedures.map(
                                                                        (procedure, index) => (
                                                                            <li
                                                                                key={`best-procedure-${procedure}-${index}`}
                                                                                className="flex items-start gap-3 text-base"
                                                                                style={{
                                                                                    color: '#3f212e',
                                                                                }}
                                                                            >
                                                                                <div
                                                                                    className="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                                                                                    style={{
                                                                                        background:
                                                                                            'linear-gradient(135deg, #977c89 0%, rgba(151,124,137,0.38) 100%)',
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
                                                    <div className="p-6">
                                                        <SectionLabel
                                                            icon={Trophy}
                                                            label={t('staff.modal.stats', 'Stats')}
                                                        />
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                            {totalSurgeries && (
                                                                <div
                                                                    className="rounded-xl p-4"
                                                                    style={{
                                                                        background: insetSurface,
                                                                        border: '1px solid rgba(255,255,255,0.54)',
                                                                    }}
                                                                >
                                                                    <p
                                                                        className="text-xs uppercase tracking-[0.16em] mb-2 font-semibold"
                                                                        style={{ color: '#3f212e' }}
                                                                    >
                                                                        {t(
                                                                            'staff.modal.totalSurgeries',
                                                                            'Surgeries'
                                                                        )}
                                                                    </p>
                                                                    <p
                                                                        className="text-3xl font-bold"
                                                                        style={{ color: '#3f212e' }}
                                                                    >
                                                                        {totalSurgeries.toLocaleString()}
                                                                        +
                                                                    </p>
                                                                </div>
                                                            )}
                                                            {happyPatientsPercent !== undefined && (
                                                                <div
                                                                    className="rounded-xl p-4"
                                                                    style={{
                                                                        background: insetSurface,
                                                                        border: '1px solid rgba(255,255,255,0.54)',
                                                                    }}
                                                                >
                                                                    <p
                                                                        className="text-xs uppercase tracking-[0.16em] mb-2 font-semibold"
                                                                        style={{ color: '#3f212e' }}
                                                                    >
                                                                        {t(
                                                                            'staff.modal.happyPatients',
                                                                            'Happy Patients'
                                                                        )}
                                                                    </p>
                                                                    <p
                                                                        className="text-3xl font-bold"
                                                                        style={{ color: '#3f212e' }}
                                                                    >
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
                                                    <div className="p-6">
                                                        <SectionLabel
                                                            icon={Users}
                                                            label={t(
                                                                'staff.modal.patientAssessment',
                                                                'Patient Assessment'
                                                            )}
                                                        />
                                                        <p
                                                            className="text-base leading-relaxed"
                                                            style={{ color: '#3f212e' }}
                                                        >
                                                            {selectedItem.patientAssessment}
                                                        </p>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {/* Specialized Roles */}
                                            {specializedRoles.length > 0 && (
                                                <GlassCard delay={10}>
                                                    <div className="p-6">
                                                        <SectionLabel
                                                            icon={Briefcase}
                                                            label={t(
                                                                'staff.modal.specializedRoles',
                                                                'Specialized Roles'
                                                            )}
                                                        />
                                                        <ul className="space-y-2.5">
                                                            {specializedRoles.map((role, index) => (
                                                                <li
                                                                    key={`role-${role}-${index}`}
                                                                    className="flex items-start gap-3 text-base"
                                                                    style={{ color: '#3f212e' }}
                                                                >
                                                                    <div
                                                                        className="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                                                                        style={{
                                                                            background:
                                                                                'linear-gradient(135deg, #977c89 0%, rgba(151,124,137,0.38) 100%)',
                                                                        }}
                                                                    />
                                                                    {role}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </GlassCard>
                                            )}

                                            {/* Certifications */}
                                            {certifications.length > 0 && (
                                                <GlassCard delay={12}>
                                                    <div className="p-6">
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
                                                                    className="flex items-start gap-4 p-4 rounded-xl"
                                                                    style={{
                                                                        background: insetSurface,
                                                                        border: '1px solid rgba(255,255,255,0.52)',
                                                                    }}
                                                                >
                                                                    <Award
                                                                        className="w-5 h-5 mt-0.5 flex-shrink-0"
                                                                        style={{ color: '#866877' }}
                                                                    />
                                                                    <div>
                                                                        <p
                                                                            className="text-base font-semibold"
                                                                            style={{
                                                                                color: '#3f212e',
                                                                            }}
                                                                        >
                                                                            {cert.name}
                                                                        </p>
                                                                        {(cert.year ||
                                                                            cert.institution) && (
                                                                            <p
                                                                                className="text-sm mt-0.5"
                                                                                style={{
                                                                                    color: '#3f212e',
                                                                                }}
                                                                            >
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
                                                    <div className="p-6">
                                                        <SectionLabel
                                                            icon={Trophy}
                                                            label={t(
                                                                'staff.modal.achievements',
                                                                'Notable Achievements'
                                                            )}
                                                        />
                                                        <div className="space-y-3">
                                                            {notableAchievements.map(
                                                                (achievement, index) => (
                                                                    <div
                                                                        key={`achievement-${achievement}-${index}`}
                                                                        className="flex items-start gap-3.5 text-base"
                                                                        style={{ color: '#3f212e' }}
                                                                    >
                                                                        <div
                                                                            className="flex items-center justify-center w-6 h-6 rounded-lg mt-0.5 flex-shrink-0"
                                                                            style={{
                                                                                background:
                                                                                    'linear-gradient(135deg, rgba(174,145,157,0.22) 0%, rgba(134,104,119,0.14) 100%)',
                                                                                border: '1px solid rgba(151,124,137,0.20)',
                                                                            }}
                                                                        >
                                                                            <Sparkles
                                                                                className="w-3 h-3"
                                                                                style={{
                                                                                    color: '#866877',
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
                                </div>
                            </div>

                            {/* ═══ FOOTER ═══ */}
                            <div className="mx-7 sm:mx-10 xl:mx-14">
                                {/* Golden footer divider */}
                                <div
                                    className="h-px mb-6"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.45) 12%, rgba(228,210,168,0.78) 35%, rgba(240,222,180,0.92) 50%, rgba(228,210,168,0.78) 65%, rgba(206,185,148,0.45) 88%, transparent 100%)',
                                    }}
                                />
                            </div>
                            <motion.div
                                className="mx-7 sm:mx-10 xl:mx-14 mb-8 flex flex-wrap items-center gap-3"
                                style={{}}
                                custom={14}
                                variants={fadeInUp}
                                initial="hidden"
                                animate="visible"
                            >
                                {selectedItem.id && (
                                    <button
                                        onClick={() => setShowCertifications(true)}
                                        className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-semibold transition-all duration-300 hover:scale-[1.02] tracking-wide"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(151,124,137,0.18) 0%, rgba(174,145,157,0.10) 100%)',
                                            border: '1px solid rgba(151,124,137,0.30)',
                                            color: '#3f212e',
                                        }}
                                    >
                                        <Award className="w-4 h-4" style={{ color: '#866877' }} />
                                        {t('staff.viewCertifications', 'View Certifications')}
                                    </button>
                                )}
                                <button
                                    onClick={onClose}
                                    className="inline-flex items-center px-7 py-3 rounded-full text-sm font-semibold transition-all duration-300 hover:scale-[1.02] ml-auto tracking-wide"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, #5b3b4a 0%, #3f212e 100%)',
                                        color: 'rgba(245,240,237,0.96)',
                                        boxShadow: '0 4px 22px rgba(63,33,46,0.32)',
                                    }}
                                >
                                    {t('buttons.close', 'Close')}
                                </button>
                            </motion.div>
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

            <style>{`
                [data-bp='team-modal'] .staff-modal-heading-fixed {
                    color: #3f212e !important;
                    -webkit-text-fill-color: #3f212e !important;
                    background: none !important;
                    background-image: none !important;
                    -webkit-background-clip: border-box !important;
                    background-clip: border-box !important;
                    text-shadow: none !important;
                }
            `}</style>
        </AnimatePresence>,
        document.body
    );
};
