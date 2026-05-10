import { useEffect, useState, useCallback, useRef } from 'react';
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
    ChevronRight,
    type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SmartImage from '@/components/images/SmartImage';
import { RotatingImages } from './RotatingImages';
import { CertificationsModal } from './CertificationsModal';
import { SharedElement } from './motion/SharedElement';

// ─── Canonical Token Registry (DESIGN.md) ──────────────────────────────────
// brand-plum-deeper  : #3F212E  — headings, high-contrast text
// brand-plum-dark    : #5B3B4A  — primary typography, CTA fills
// brand-plum-deep    : #775262  — accent, section labels
// brand-plum-light   : #977C89  — icon fills, secondary accents
// brand-plum-soft    : #AE919D  — tag borders, subtle accents
// brand-plum-mid-dark: #866877  — icon strokes, muted accents
// brand-champagne    : #CEA378  — signature accent, gold highlights
// text-primary       : #2E192B  — all readable body text
// text-secondary     : rgba(46,25,43,0.82)
// text-muted         : rgba(46,25,43,0.55)
// border-glass       : rgba(206,163,120,0.18)
// border-glass-strong: rgba(206,163,120,0.38)
// glass-violet       : rgba(139,92,246,0.14)  — glass border accent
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

// ─── Motion variants ─────────────────────────────────────────────────────────
const stagger: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.065, delayChildren: 0.12 } },
};

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
    },
};

const scaleIn: Variants = {
    hidden: { opacity: 0, scale: 0.94 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    },
};

// ─── Glass surface tokens ────────────────────────────────────────────────────
const MODAL_SURFACE =
    'linear-gradient(160deg, rgba(255,253,250,0.97) 0%, rgba(252,248,242,0.95) 45%, rgba(250,245,238,0.96) 100%)';

const MODAL_BORDER =
    'linear-gradient(148deg, rgba(91,59,74,0.38) 0%, rgba(119,82,98,0.38) 18%, rgba(151,124,137,0.38) 38%, rgba(174,145,157,0.38) 50%, rgba(151,124,137,0.38) 62%, rgba(134,104,119,0.38) 82%, rgba(63,33,46,0.38) 100%)';

const CARD_SURFACE =
    'linear-gradient(160deg, rgba(255,253,250,0.82) 0%, rgba(252,248,242,0.76) 45%, rgba(250,245,238,0.72) 100%)';

const CARD_BORDER =
    'linear-gradient(135deg, rgba(255,255,255,0.90) 0%, rgba(228,221,226,0.58) 26%, rgba(139,92,246,0.12) 54%, rgba(206,163,120,0.28) 82%, rgba(255,255,255,0.74) 100%)';

const INSET_SURFACE =
    'linear-gradient(155deg, rgba(255,255,255,0.68) 0%, rgba(247,242,237,0.56) 100%)';

const HEADER_SURFACE =
    'linear-gradient(155deg, rgba(255,253,250,0.90) 0%, rgba(252,248,242,0.86) 50%, rgba(250,245,238,0.88) 100%)';

const CHAMPAGNE_LINE =
    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.38) 10%, rgba(228,210,168,0.78) 35%, rgba(240,222,180,0.94) 50%, rgba(228,210,168,0.78) 65%, rgba(206,185,148,0.38) 90%, transparent 100%)';

const CHAMPAGNE_LINE_TOP =
    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.32) 8%, rgba(228,210,168,0.72) 32%, rgba(240,222,180,0.92) 50%, rgba(228,210,168,0.72) 68%, rgba(206,185,148,0.32) 92%, transparent 100%)';

const procedureDescriptionFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

// ─── Metric pill ─────────────────────────────────────────────────────────────
const MetricPill = ({
    icon: Icon,
    value,
    label,
}: {
    icon: LucideIcon;
    value: string;
    label: string;
}) => (
    <div
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold tracking-wide select-none"
        style={{
            background: INSET_SURFACE,
            border: '1px solid rgba(255,255,255,0.62)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.82), 0 4px 16px -10px rgba(63,33,46,0.18)',
            color: '#3F212E',
        }}
    >
        <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#866877' }} />
        <span className="font-bold">{value}</span>
        <span style={{ color: 'rgba(46,25,43,0.62)' }}>{label}</span>
    </div>
);

// ─── Language chip ────────────────────────────────────────────────────────────
const LangChip = ({ label }: { label: string }) => (
    <span
        className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold tracking-[0.08em] uppercase"
        style={{
            background: INSET_SURFACE,
            border: '1px solid rgba(255,255,255,0.54)',
            color: 'rgba(46,25,43,0.72)',
        }}
    >
        {label}
    </span>
);

// ─── Specialization tag ───────────────────────────────────────────────────────
const SpecTag = ({ label }: { label: string }) => (
    <span
        className="group inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold tracking-wide transition-all duration-200 ease-in-out"
        style={{
            background:
                'linear-gradient(140deg, rgba(255,255,255,0.76) 0%, rgba(248,241,235,0.62) 58%, rgba(243,232,219,0.58) 100%)',
            border: '1px solid rgba(255,255,255,0.66)',
            boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.82), 0 8px 18px -14px rgba(63,33,46,0.34), 0 0 0 1px rgba(206,163,120,0.10)',
            color: '#3F212E',
            fontFamily: procedureDescriptionFontFamily,
        }}
    >
        <span
            className="h-2 w-2 rounded-full transition-all duration-200 ease-in-out group-hover:scale-110"
            style={{
                background:
                    'linear-gradient(135deg, rgba(206,163,120,0.95) 0%, rgba(151,124,137,0.82) 100%)',
                boxShadow: '0 0 10px rgba(206,163,120,0.34)',
            }}
            aria-hidden="true"
        />
        <Star className="h-3 w-3 flex-shrink-0" style={{ color: '#977C89' }} />
        {label}
    </span>
);

// ─── Bullet row ───────────────────────────────────────────────────────────────
const BulletRow = ({ text }: { text: string }) => (
    <li className="flex items-start gap-3 text-base leading-[1.7]" style={{ color: '#2E192B' }}>
        <div
            className="w-[6px] h-[6px] rounded-full mt-[0.55em] flex-shrink-0"
            style={{
                background: 'linear-gradient(135deg, #977C89 0%, rgba(151,124,137,0.38) 100%)',
            }}
        />
        {text}
    </li>
);

// ─── Section label ────────────────────────────────────────────────────────────
const SectionLabel = ({
    icon: Icon,
    label,
    textStyle,
}: {
    icon: LucideIcon;
    label: string;
    textStyle?: React.CSSProperties;
}) => (
    <div className="flex items-center gap-2.5 mb-5">
        <div
            className="flex items-center justify-center w-8 h-8 rounded-xl flex-shrink-0"
            style={{
                background:
                    'linear-gradient(135deg, rgba(174,145,157,0.20) 0%, rgba(134,104,119,0.10) 100%)',
                border: '1px solid rgba(151,124,137,0.22)',
            }}
        >
            <Icon className="w-3.5 h-3.5" style={{ color: '#866877' }} />
        </div>
        <h4
            className="text-[0.7rem] font-bold uppercase tracking-[0.22em]"
            style={{ color: '#775262', ...textStyle }}
        >
            {label}
        </h4>
    </div>
);

// ─── Section divider ──────────────────────────────────────────────────────────
const SectionDivider = () => <div className="h-px w-full" style={{ background: CHAMPAGNE_LINE }} />;

// ─── Premium glass card ───────────────────────────────────────────────────────
const GlassCard = ({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) => (
    <motion.div className={`relative ${className}`} variants={fadeUp}>
        {/* Gradient border shell */}
        <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{ background: CARD_BORDER, padding: '1px' }}
        />
        {/* Frosted inner surface */}
        <div
            className="relative rounded-2xl overflow-hidden"
            style={{
                background: CARD_SURFACE,
                backdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                WebkitBackdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                border: '1px solid rgba(255,255,255,0.50)',
                boxShadow:
                    '0 16px 32px -20px rgba(63,33,46,0.18), inset 0 1px 0 rgba(255,255,255,0.86), inset 0 -1px 0 rgba(206,163,120,0.08)',
            }}
        >
            {/* Apex sheen */}
            <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 24% 0%, rgba(255,255,255,0.60) 0%, transparent 52%), radial-gradient(ellipse at 80% 100%, rgba(228,221,226,0.16) 0%, transparent 40%)',
                }}
            />
            <div className="relative z-10">{children}</div>
        </div>
    </motion.div>
);

// ─── Main modal ───────────────────────────────────────────────────────────────
export const StaffModal = ({ selectedItem, onClose }: StaffModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
    const [showCertifications, setShowCertifications] = useState(false);
    const [rotatingImages, setRotatingImages] = useState<string[]>([]);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);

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

    useEffect(() => {
        if (!selectedItem || !scrollContainerRef.current) return;
        requestAnimationFrame(() => {
            if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = 0;
            }
        });
    }, [selectedItem]);

    if (!selectedItem || !mounted) return null;

    const normalizeList = (items?: string[]) =>
        (items ?? []).map((i) => i?.trim()).filter((i): i is string => Boolean(i));

    const specializations = normalizeList(selectedItem.specializations);
    const groupsClubs = normalizeList(selectedItem.groupsClubs);
    const bestProcedures = normalizeList(selectedItem.bestProcedures);
    const specializedRoles = normalizeList(selectedItem.specializedRoles);
    const languages = normalizeList(selectedItem.languages);
    const notableAchievements = normalizeList(selectedItem.notableAchievements);
    const topSkills = selectedItem.topSkills?.trim();
    const patientStyle = selectedItem.patientStyle?.trim();
    const totalSurgeries = selectedItem.stats?.totalSurgeries;
    const certifications = (selectedItem.certificationsList ?? []).filter((cert) =>
        Boolean(cert.name?.trim() || cert.institution?.trim() || cert.year)
    );

    const hasStats = Boolean(totalSurgeries);
    const hasExtendedProfile =
        selectedItem.yearsOfExperience ||
        selectedItem.patientAssessment ||
        topSkills ||
        patientStyle ||
        groupsClubs.length > 0 ||
        bestProcedures.length > 0 ||
        hasStats ||
        specializations.length > 0 ||
        certifications.length > 0 ||
        specializedRoles.length > 0 ||
        notableAchievements.length > 0;

    return createPortal(
        <AnimatePresence>
            {/*
             * ── Overlay architecture ──────────────────────────────────────────
             * Layer 1 (fixed, non-scrolling): backdrop + fade animation.
             *   overflow:hidden so the backdrop never scrolls.
             * Layer 2 (absolute inset, overflow-y-auto): the scroll container.
             *   Uses min-h-full + flex items-center so the modal is always
             *   geometrically centered, even when content is shorter than the
             *   viewport. When content is taller, the scroll container takes
             *   over — the modal starts at the top of the scrollable area with
             *   padding, which is the correct UX on all browsers (Chrome,
             *   Firefox, Safari).
             * This pattern is identical to how Radix Dialog, MUI Modal, and
             * Headless UI center their overlays cross-browser.
             * ─────────────────────────────────────────────────────────────────
             */}
            <motion.div
                key={`staff-modal-overlay-${selectedItem.id ?? selectedItem.name}`}
                data-bp="team-modal"
                role="dialog"
                aria-modal="true"
                aria-label={selectedItem.name}
                className={`fixed inset-0 z-[9999] overflow-hidden ${
                    showCertifications ? 'pointer-events-none' : ''
                }`}
                style={{ isolation: 'isolate' } as React.CSSProperties}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
            >
                {/* Backdrop — deep plum vignette with ambient halos */}
                <div
                    data-testid="staff-modal-backdrop"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 30%, rgba(63,33,46,0.82) 0%, rgba(18,8,14,0.94) 100%)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                    }}
                />
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 16% 16%, rgba(174,145,157,0.11) 0%, transparent 40%), radial-gradient(ellipse at 84% 82%, rgba(134,104,119,0.09) 0%, transparent 38%), radial-gradient(ellipse at 50% 100%, rgba(206,163,120,0.06) 0%, transparent 32%)',
                    }}
                />

                {/* ── Scroll container + centering wrapper ── */}
                <div
                    ref={scrollContainerRef}
                    className="absolute inset-0 overflow-y-auto overscroll-contain"
                    onClick={onClose}
                    style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
                >
                    {/*
                     * min-h-full ensures this inner div stretches to at least
                     * the full scroll container height, so items-center has
                     * something to center against. Works in Chrome, Firefox,
                     * and Safari 14+.
                     */}
                    <div
                        data-testid="staff-modal-centering-wrapper"
                        className="flex min-h-screen items-center justify-center p-3 sm:p-5 lg:p-8"
                        style={
                            {
                                paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
                                paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                            } as React.CSSProperties
                        }
                    >

                {/* ── Modal container ── */}
                <motion.div
                    data-testid="staff-modal-container"
                    variants={scaleIn}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    className="relative w-full max-w-5xl flex flex-col rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        minHeight: 'min(560px, 90vh)',
                        maxHeight: '92vh',
                        willChange: 'transform, opacity',
                        WebkitBackfaceVisibility: 'hidden',
                        backfaceVisibility: 'hidden',
                        boxShadow:
                            '0 72px 144px -32px rgba(63,33,46,0.62), 0 24px 56px -16px rgba(63,33,46,0.32), 0 0 0 1px rgba(174,145,157,0.20)',
                    }}
                >
                    {/* Layer A: gradient border shell */}
                    <div
                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] pointer-events-none"
                        style={{ background: MODAL_BORDER, padding: '1px' }}
                    />

                    {/* Layer B: frosted glass modal surface */}
                    <div
                        className="relative flex flex-col min-h-0 flex-1 rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden"
                        style={{
                            background: MODAL_SURFACE,
                            backdropFilter: 'blur(48px) saturate(1.22) brightness(1.01)',
                            WebkitBackdropFilter: 'blur(48px) saturate(1.22) brightness(1.01)',
                        }}
                    >
                        {/* Layer C: inner luminance wash */}
                        <div
                            className="absolute inset-0 pointer-events-none z-0"
                            style={{
                                background:
                                    'linear-gradient(160deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.14) 36%, rgba(228,221,226,0.10) 64%, rgba(245,237,228,0.28) 100%)',
                            }}
                        />
                        {/* Layer D: radial apex highlight */}
                        <div
                            className="absolute inset-0 pointer-events-none z-0"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 28% 0%, rgba(255,255,255,0.72) 0%, transparent 44%), radial-gradient(ellipse at 76% 100%, rgba(206,163,120,0.10) 0%, transparent 40%)',
                            }}
                        />

                        {/* Decorative champagne top bar */}
                        <div
                            className="absolute top-0 left-0 right-0 h-[2px] z-20 pointer-events-none"
                            style={{ background: CHAMPAGNE_LINE_TOP }}
                        />

                        {/* ── Close button ── */}
                        <motion.button
                            onClick={onClose}
                            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center justify-center w-10 h-10 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                            style={
                                {
                                    background:
                                        'linear-gradient(135deg, rgba(174,145,157,0.18) 0%, rgba(134,104,119,0.10) 100%)',
                                    backdropFilter: 'blur(16px)',
                                    WebkitBackdropFilter: 'blur(16px)',
                                    border: '1px solid rgba(174,145,157,0.30)',
                                    focusRingColor: '#977C89',
                                } as React.CSSProperties
                            }
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.94 }}
                            transition={{ duration: 0.18 }}
                            aria-label={t('buttons.close', 'Close')}
                        >
                            <X size={16} style={{ color: '#5B3B4A' }} strokeWidth={2.2} />
                        </motion.button>

                        {/* ══════════════════════════════════════════════════
                            SCROLLABLE CONTENT
                        ══════════════════════════════════════════════════ */}
                        <div
                            className="overflow-y-auto flex-1 min-h-0 overscroll-contain relative z-10"
                            style={{
                                scrollbarWidth: 'thin',
                                scrollbarColor: 'rgba(151,124,137,0.35) transparent',
                            }}
                        >
                            {/* ── PROFILE HEADER CARD ── */}
                            <motion.div
                                className="mx-4 sm:mx-6 lg:mx-8 mt-6 sm:mt-8 mb-0 rounded-2xl sm:rounded-3xl overflow-hidden relative"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.55,
                                    ease: [0.22, 1, 0.36, 1],
                                    delay: 0.08,
                                }}
                                style={{
                                    background: HEADER_SURFACE,
                                    backdropFilter: 'blur(32px) saturate(1.45)',
                                    WebkitBackdropFilter: 'blur(32px) saturate(1.45)',
                                    border: '1px solid rgba(255,255,255,0.54)',
                                    boxShadow:
                                        '0 12px 32px -16px rgba(63,33,46,0.14), inset 0 1px 0 rgba(255,255,255,0.90)',
                                }}
                            >
                                {/* Gradient border shimmer */}
                                <div
                                    className="absolute inset-0 rounded-2xl sm:rounded-3xl pointer-events-none"
                                    style={{
                                        background: CARD_BORDER,
                                        padding: '1px',
                                        opacity: 0.7,
                                    }}
                                />
                                {/* Top champagne accent line */}
                                <div
                                    className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                                    style={{ background: CHAMPAGNE_LINE_TOP }}
                                />

                                <div className="relative flex flex-col sm:flex-row gap-0">
                                    {/* Left — Photo */}
                                    {(rotatingImages.length > 0 || selectedItem.image) && (
                                        <div className="sm:w-[220px] lg:w-[260px] flex-shrink-0">
                                            <div
                                                className="relative w-full"
                                                style={{ aspectRatio: '3/4' }}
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
                                                            className="object-cover w-full h-full"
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
                                                            sizes="(max-width: 640px) 100vw, 260px"
                                                            style={{ objectPosition: '50% 15%' }}
                                                            criticalVisual
                                                        />
                                                    </SharedElement>
                                                ) : null}
                                                {/* Photo fade-right on desktop */}
                                                <div
                                                    className="absolute inset-y-0 right-0 w-12 hidden sm:block pointer-events-none"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, rgba(252,248,242,0.90) 100%)',
                                                    }}
                                                />
                                                {/* Photo fade-bottom on mobile */}
                                                <div
                                                    className="absolute inset-x-0 bottom-0 h-12 sm:hidden pointer-events-none"
                                                    style={{
                                                        background:
                                                            'linear-gradient(180deg, transparent 0%, rgba(252,248,242,0.90) 100%)',
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Right — Identity */}
                                    <div className="flex-1 min-w-0 px-6 sm:px-8 pt-6 sm:pt-8 pb-6 sm:pb-7 flex flex-col justify-center gap-4">
                                        {/* Name + role */}
                                        <div>
                                            <h2
                                                className="amc-staff-name text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight pr-10"
                                                style={{
                                                    color: '#3F212E',
                                                    fontFamily: procedureDescriptionFontFamily,
                                                }}
                                            >
                                                {selectedItem.name}
                                            </h2>
                                            <p
                                                className="amc-staff-name mt-2 text-base sm:text-lg font-medium leading-snug tracking-wide"
                                                style={{
                                                    color: 'rgba(46,25,43,0.65)',
                                                    fontFamily: procedureDescriptionFontFamily,
                                                }}
                                            >
                                                {selectedItem.role}
                                            </p>
                                        </div>

                                        {/* Champagne ornamental divider */}
                                        <div className="flex items-center gap-0">
                                            <div
                                                className="h-px w-10"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.72) 100%)',
                                                }}
                                            />
                                            <div
                                                className="w-1 h-1 rounded-full mx-2 flex-shrink-0"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(240,222,180,0.95) 0%, rgba(206,185,148,0.70) 100%)',
                                                    boxShadow: '0 0 6px rgba(228,210,168,0.58)',
                                                }}
                                            />
                                            <div
                                                className="h-px w-24 sm:w-36"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, rgba(228,210,168,0.76) 0%, rgba(206,185,148,0.32) 60%, transparent 100%)',
                                                }}
                                            />
                                        </div>

                                        {/* Quick badges row */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            {selectedItem.yearsOfExperience && (
                                                <MetricPill
                                                    icon={Clock}
                                                    value={`${selectedItem.yearsOfExperience}+`}
                                                    label={t('staff.modal.yearsExp', 'yrs exp.')}
                                                />
                                            )}
                                            {totalSurgeries && (
                                                <MetricPill
                                                    icon={Trophy}
                                                    value={`${totalSurgeries.toLocaleString()}+`}
                                                    label={t(
                                                        'staff.modal.procedures',
                                                        'procedures'
                                                    )}
                                                />
                                            )}
                                        </div>

                                        {/* Language chips */}
                                        {languages.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {languages.map((lang, index) => (
                                                    <LangChip
                                                        key={`lang-${lang}-${index}`}
                                                        label={lang}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>

                            {/* ── BODY — extended profile ── */}
                            <motion.div
                                className="px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4"
                                variants={stagger}
                                initial="hidden"
                                animate="visible"
                                style={{ fontFamily: procedureDescriptionFontFamily }}
                            >
                                {/* Bio */}
                                {selectedItem.bio && (
                                    <motion.div variants={fadeUp}>
                                        <p
                                            className="text-base sm:text-lg leading-[1.88] whitespace-pre-wrap"
                                            style={{ color: '#2E192B' }}
                                        >
                                            {selectedItem.bio}
                                        </p>
                                    </motion.div>
                                )}

                                {hasExtendedProfile && (
                                    <>
                                        {/* Section divider */}
                                        {selectedItem.bio && (
                                            <motion.div variants={fadeUp} className="py-1">
                                                <SectionDivider />
                                            </motion.div>
                                        )}

                                        {/* Specializations */}
                                        {specializations.length > 0 && (
                                            <GlassCard>
                                                <div className="relative overflow-hidden p-5 sm:p-6">
                                                    <div
                                                        className="pointer-events-none absolute inset-0"
                                                        style={{
                                                            background:
                                                                'radial-gradient(ellipse at 14% 4%, rgba(255,255,255,0.58) 0%, transparent 48%), radial-gradient(ellipse at 84% 100%, rgba(206,163,120,0.16) 0%, transparent 45%)',
                                                        }}
                                                    />
                                                    <SectionLabel
                                                        icon={Sparkles}
                                                        label={t(
                                                            'staff.modal.specializations',
                                                            'Specializations'
                                                        )}
                                                        textStyle={{
                                                            fontFamily:
                                                                procedureDescriptionFontFamily,
                                                        }}
                                                    />
                                                    <div
                                                        className="relative z-10 rounded-2xl p-3 sm:p-4"
                                                        style={{
                                                            background:
                                                                'linear-gradient(145deg, rgba(255,255,255,0.54) 0%, rgba(247,241,235,0.36) 100%)',
                                                            border: '1px solid rgba(255,255,255,0.58)',
                                                            boxShadow:
                                                                'inset 0 1px 0 rgba(255,255,255,0.82), 0 12px 24px -18px rgba(63,33,46,0.24)',
                                                        }}
                                                    >
                                                        <ul className="flex flex-wrap gap-2.5" aria-label={t(
                                                            'staff.modal.specializations',
                                                            'Specializations'
                                                        )}>
                                                            {specializations.map((spec, index) => (
                                                                <li key={`spec-${spec}-${index}`}>
                                                                    <SpecTag label={spec} />
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </GlassCard>
                                        )}

                                        {/* Top Skills + Patient Style */}
                                        {(topSkills || patientStyle) && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {topSkills && (
                                                    <GlassCard>
                                                        <div className="p-5 sm:p-6 h-full">
                                                            <SectionLabel
                                                                icon={Star}
                                                                label={t(
                                                                    'staff.modal.topSkills',
                                                                    'Top Skills'
                                                                )}
                                                            />
                                                            <p
                                                                className="text-sm sm:text-base leading-[1.76] whitespace-pre-wrap"
                                                                style={{ color: '#2E192B' }}
                                                            >
                                                                {topSkills}
                                                            </p>
                                                        </div>
                                                    </GlassCard>
                                                )}
                                                {patientStyle && (
                                                    <GlassCard>
                                                        <div className="p-5 sm:p-6 h-full">
                                                            <SectionLabel
                                                                icon={Users}
                                                                label={t(
                                                                    'staff.modal.patientStyle',
                                                                    'Patient Approach'
                                                                )}
                                                            />
                                                            <p
                                                                className="text-sm sm:text-base leading-[1.76] whitespace-pre-wrap"
                                                                style={{ color: '#2E192B' }}
                                                            >
                                                                {patientStyle}
                                                            </p>
                                                        </div>
                                                    </GlassCard>
                                                )}
                                            </div>
                                        )}

                                        {/* Groups & Clubs + Best Procedures */}
                                        {(groupsClubs.length > 0 || bestProcedures.length > 0) && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {groupsClubs.length > 0 && (
                                                    <GlassCard>
                                                        <div className="p-5 sm:p-6 h-full">
                                                            <SectionLabel
                                                                icon={BadgeCheck}
                                                                label={t(
                                                                    'staff.modal.groupsClubs',
                                                                    'Groups & Clubs'
                                                                )}
                                                            />
                                                            <div className="flex flex-wrap gap-2">
                                                                {groupsClubs.map((group, index) => (
                                                                    <span
                                                                        key={`group-${group}-${index}`}
                                                                        className="px-3 py-1.5 rounded-lg text-sm font-medium"
                                                                        style={{
                                                                            background:
                                                                                INSET_SURFACE,
                                                                            border: '1px solid rgba(255,255,255,0.52)',
                                                                            color: '#3F212E',
                                                                        }}
                                                                    >
                                                                        {group}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </GlassCard>
                                                )}
                                                {bestProcedures.length > 0 && (
                                                    <GlassCard>
                                                        <div className="p-5 sm:p-6 h-full">
                                                            <SectionLabel
                                                                icon={Briefcase}
                                                                label={t(
                                                                    'staff.modal.bestProcedures',
                                                                    'Signature Procedures'
                                                                )}
                                                            />
                                                            <ul className="space-y-2">
                                                                {bestProcedures.map(
                                                                    (procedure, index) => (
                                                                        <BulletRow
                                                                            key={`proc-${procedure}-${index}`}
                                                                            text={procedure}
                                                                        />
                                                                    )
                                                                )}
                                                            </ul>
                                                        </div>
                                                    </GlassCard>
                                                )}
                                            </div>
                                        )}

                                        {/* Patient Assessment */}
                                        {selectedItem.patientAssessment && (
                                            <GlassCard>
                                                <div className="p-5 sm:p-6">
                                                    <SectionLabel
                                                        icon={Users}
                                                        label={t(
                                                            'staff.modal.patientAssessment',
                                                            'Patient Assessment'
                                                        )}
                                                    />
                                                    <p
                                                        className="text-sm sm:text-base leading-[1.76] whitespace-pre-wrap"
                                                        style={{ color: '#2E192B' }}
                                                    >
                                                        {selectedItem.patientAssessment}
                                                    </p>
                                                </div>
                                            </GlassCard>
                                        )}

                                        {/* Specialized Roles */}
                                        {specializedRoles.length > 0 && (
                                            <GlassCard>
                                                <div className="p-5 sm:p-6">
                                                    <SectionLabel
                                                        icon={Briefcase}
                                                        label={t(
                                                            'staff.modal.specializedRoles',
                                                            'Specialized Roles'
                                                        )}
                                                    />
                                                    <ul className="space-y-2">
                                                        {specializedRoles.map((role, index) => (
                                                            <BulletRow
                                                                key={`role-${role}-${index}`}
                                                                text={role}
                                                            />
                                                        ))}
                                                    </ul>
                                                </div>
                                            </GlassCard>
                                        )}

                                        {/* Certifications */}
                                        {certifications.length > 0 && (
                                            <GlassCard>
                                                <div className="p-5 sm:p-6">
                                                    <SectionLabel
                                                        icon={Shield}
                                                        label={t(
                                                            'staff.modal.certifications',
                                                            'Certifications & Credentials'
                                                        )}
                                                    />
                                                    <div className="space-y-2.5">
                                                        {certifications.map((cert, index) => (
                                                            <div
                                                                key={`cert-${cert.name}-${cert.year ?? 'na'}-${cert.institution ?? 'na'}-${index}`}
                                                                className="flex items-start gap-3.5 p-4 rounded-xl"
                                                                style={{
                                                                    background: INSET_SURFACE,
                                                                    border: '1px solid rgba(255,255,255,0.52)',
                                                                }}
                                                            >
                                                                <Award
                                                                    className="w-4 h-4 mt-[3px] flex-shrink-0"
                                                                    style={{ color: '#866877' }}
                                                                />
                                                                <div className="min-w-0">
                                                                    <p
                                                                        className="text-sm font-semibold leading-snug"
                                                                        style={{
                                                                            color: '#3F212E',
                                                                        }}
                                                                    >
                                                                        {cert.name}
                                                                    </p>
                                                                    {(cert.year ||
                                                                        cert.institution) && (
                                                                        <p
                                                                            className="text-xs mt-1 leading-relaxed"
                                                                            style={{
                                                                                color: 'rgba(46,25,43,0.55)',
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
                                            <GlassCard>
                                                <div className="p-5 sm:p-6">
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
                                                                    key={`ach-${achievement}-${index}`}
                                                                    className="flex items-start gap-3 text-sm sm:text-base leading-[1.72]"
                                                                    style={{ color: '#2E192B' }}
                                                                >
                                                                    <div
                                                                        className="flex items-center justify-center w-5 h-5 rounded-lg mt-[2px] flex-shrink-0"
                                                                        style={{
                                                                            background:
                                                                                'linear-gradient(135deg, rgba(174,145,157,0.20) 0%, rgba(134,104,119,0.12) 100%)',
                                                                            border: '1px solid rgba(151,124,137,0.18)',
                                                                        }}
                                                                    >
                                                                        <Sparkles
                                                                            className="w-2.5 h-2.5"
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
                                    </>
                                )}

                                {/* Bottom spacer for footer clearance */}
                                <div className="h-2" />
                            </motion.div>
                        </div>

                        {/* ══════════════════════════════════════════════════
                            STICKY FOOTER ACTION BAR
                        ══════════════════════════════════════════════════ */}
                        <div
                            className="relative z-20 flex-shrink-0"
                            style={{
                                background:
                                    'linear-gradient(180deg, rgba(252,248,242,0.0) 0%, rgba(252,248,242,0.96) 28%, rgba(252,248,242,1.0) 100%)',
                            }}
                        >
                            {/* Champagne divider */}
                            <div
                                className="mx-4 sm:mx-6 lg:mx-8 h-px"
                                style={{ background: CHAMPAGNE_LINE }}
                            />

                            <motion.div
                                className="flex flex-wrap items-center gap-3 px-4 sm:px-6 lg:px-8 py-4 sm:py-5"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4, duration: 0.4, ease: 'easeOut' }}
                            >
                                {selectedItem.id && (
                                    <button
                                        onClick={() => setShowCertifications(true)}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold tracking-wide transition-all duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(151,124,137,0.14) 0%, rgba(174,145,157,0.08) 100%)',
                                            border: '1px solid rgba(151,124,137,0.26)',
                                            color: '#3F212E',
                                        }}
                                    >
                                        <Award
                                            className="w-3.5 h-3.5"
                                            style={{ color: '#866877' }}
                                        />
                                        {t('staff.viewCertifications', 'View Certifications')}
                                        <ChevronRight className="w-3.5 h-3.5 ml-0.5 opacity-50" />
                                    </button>
                                )}

                                <button
                                    onClick={onClose}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold tracking-wide transition-all duration-200 hover:scale-[1.02] ml-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, #5B3B4A 0%, #3F212E 100%)',
                                        color: 'rgba(245,240,237,0.96)',
                                        boxShadow:
                                            '0 4px 18px rgba(63,33,46,0.28), inset 0 1px 0 rgba(255,255,255,0.08)',
                                    }}
                                >
                                    {t('buttons.close', 'Close')}
                                </button>
                            </motion.div>
                        </div>
                    </div>
                </motion.div>
                    </div>{/* end centering wrapper */}
                </div>{/* end scroll container */}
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
                /* Enforce plum text — override any gradient text interference */
                [data-bp='team-modal'] .amc-staff-name {
                    color: #3F212E !important;
                    -webkit-text-fill-color: #3F212E !important;
                    background: none !important;
                    background-image: none !important;
                    -webkit-background-clip: border-box !important;
                    background-clip: border-box !important;
                    text-shadow: none !important;
                }
                /* Cross-browser scrollbar — webkit */
                [data-bp='team-modal'] ::-webkit-scrollbar {
                    width: 4px;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-track {
                    background: transparent;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-thumb {
                    background: rgba(151, 124, 137, 0.32);
                    border-radius: 2px;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-thumb:hover {
                    background: rgba(151, 124, 137, 0.52);
                }
                /* Reduced-motion parity */
                @media (prefers-reduced-motion: reduce) {
                    [data-bp='team-modal'] * {
                        animation-duration: 0.01ms !important;
                        transition-duration: 0.01ms !important;
                    }
                }
                /* Firefox scrollbar */
                [data-bp='team-modal'] .overflow-y-auto {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(151,124,137,0.32) transparent;
                }
            `}</style>
        </AnimatePresence>,
        document.body
    );
};
