import { useEffect, useState, useCallback, useRef, useSyncExternalStore } from 'react';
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
import { RotatingImages } from '../RotatingImages';
import { CertificationsModal } from '../CertificationsModal';
import { SharedElement } from '@/components/motion/SharedElement';

/* ═══════════════════════════════════════════════════════════════════════════════
   CANONICAL TOKEN REGISTRY — derived from DESIGN.md
   All colour values below are extracted from the AMC Brand Colours registry.
   Never override with ad-hoc hex values.
   ═══════════════════════════════════════════════════════════════════════════════ */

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

export interface StaffModalOriginRect {
    top: number;
    left: number;
    width: number;
    height: number;
    /** Viewport dimensions captured at tap time — avoids race with deferred viewportSize state. */
    vpWidth?: number;
    vpHeight?: number;
}

interface StaffModalProps {
    selectedItem: StaffMember | null;
    onClose: () => void;
    originRect?: StaffModalOriginRect | null;
    /** When false the modal plays its exit animation (warm-standby support). Defaults to !!selectedItem. */
    open?: boolean;
}

interface DescPhoto {
    order_index: number;
    url: string;
}

/* ─── Motion variants ──────────────────────────────────────────────────────── */
const heroEase: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

const stagger: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: heroEase },
    },
};

/* ─── Glass surface tokens (6-layer GlassPanel model) ──────────────────────
 *  L0  Ambient glow            → outer box-shadow halos
 *  L1  Violet-gold luminescence → gradient border shell
 *  L2  Glass border frame       → translucent 0.5–1px edge
 *  L3  Main frosted glass       → backdrop-filter multi-blur surface
 *  L4  Inner luminance wash     → diagonal white gradient
 *  L5  Radial apex highlight    → elliptical bloom at top-left
 * ──────────────────────────────────────────────────────────────────────────── */

const MODAL_SURFACE =
    'linear-gradient(164deg, rgba(255,253,250,0.96) 0%, rgba(252,248,242,0.94) 40%, rgba(250,245,238,0.95) 100%)';

const MODAL_BORDER =
    'linear-gradient(148deg, rgba(91,59,74,0.32) 0%, rgba(119,82,98,0.28) 18%, rgba(174,145,157,0.24) 38%, rgba(206,163,120,0.22) 50%, rgba(174,145,157,0.24) 62%, rgba(134,104,119,0.28) 82%, rgba(63,33,46,0.32) 100%)';

const CARD_SURFACE =
    'linear-gradient(162deg, rgba(255,253,250,0.80) 0%, rgba(252,248,242,0.72) 42%, rgba(250,245,238,0.70) 100%)';

const CARD_BORDER =
    'linear-gradient(138deg, rgba(255,255,255,0.88) 0%, rgba(228,221,226,0.52) 28%, rgba(139,92,246,0.10) 52%, rgba(206,163,120,0.24) 78%, rgba(255,255,255,0.72) 100%)';

const INSET_SURFACE =
    'linear-gradient(158deg, rgba(255,255,255,0.64) 0%, rgba(247,242,237,0.50) 100%)';

const HEADER_SURFACE =
    'linear-gradient(158deg, rgba(255,253,250,0.88) 0%, rgba(252,248,242,0.84) 48%, rgba(250,245,238,0.86) 100%)';

const CHAMPAGNE_LINE =
    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.34) 10%, rgba(228,210,168,0.72) 35%, rgba(240,222,180,0.90) 50%, rgba(228,210,168,0.72) 65%, rgba(206,185,148,0.34) 90%, transparent 100%)';

const CHAMPAGNE_LINE_TOP =
    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.28) 8%, rgba(228,210,168,0.66) 32%, rgba(240,222,180,0.88) 50%, rgba(228,210,168,0.66) 68%, rgba(206,185,148,0.28) 92%, transparent 100%)';

const FONT_STACK =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

/* ─── Metric pill ──────────────────────────────────────────────────────────── */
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
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-sm font-semibold tracking-[0.04em] select-none transition-all duration-200 ease-in-out"
        style={{
            background: INSET_SURFACE,
            border: '0.5px solid rgba(255,255,255,0.58)',
            boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.78), inset 0 -0.5px 0 rgba(206,163,120,0.06), 0 2px 8px -4px rgba(63,33,46,0.12)',
            backdropFilter: 'blur(12px) saturate(1.2)',
            WebkitBackdropFilter: 'blur(12px) saturate(1.2)',
            color: '#3F212E',
            lineHeight: '1.4',
        }}
    >
        <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#866877' }} />
        <span className="font-bold" style={{ letterSpacing: '0.02em' }}>
            {value}
        </span>
        <span style={{ color: 'rgba(46,25,43,0.58)', letterSpacing: '0.03em' }}>{label}</span>
    </div>
);

/* ─── Language chip ────────────────────────────────────────────────────────── */
const LangChip = ({ label }: { label: string }) => (
    <span
        className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-[0.10em] uppercase transition-all duration-200 ease-in-out"
        style={{
            background: INSET_SURFACE,
            border: '0.5px solid rgba(255,255,255,0.50)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.72), 0 1px 4px -2px rgba(63,33,46,0.08)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: 'rgba(46,25,43,0.68)',
            lineHeight: '1.5',
        }}
    >
        {label}
    </span>
);

/* ─── Specialization tag ───────────────────────────────────────────────────── */
const SpecTag = ({ label }: { label: string }) => (
    <span
        className="inline-flex items-center rounded-2xl px-4 py-2.5 text-sm font-semibold tracking-[0.03em] transition-all duration-200 ease-in-out hover:translate-y-[-1px]"
        style={{
            background:
                'linear-gradient(142deg, rgba(255,255,255,0.72) 0%, rgba(248,241,235,0.58) 56%, rgba(243,232,219,0.54) 100%)',
            border: '0.5px solid rgba(255,255,255,0.62)',
            boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.80), inset 0 -0.5px 0 rgba(206,163,120,0.06), 0 6px 16px -12px rgba(63,33,46,0.28), 0 0 0 0.5px rgba(206,163,120,0.08)',
            backdropFilter: 'blur(16px) saturate(1.3)',
            WebkitBackdropFilter: 'blur(16px) saturate(1.3)',
            color: '#3F212E',
            fontFamily: FONT_STACK,
            lineHeight: '1.5',
        }}
    >
        {label}
    </span>
);

/* ─── Bullet row ───────────────────────────────────────────────────────────── */
const BulletRow = ({ text }: { text: string }) => (
    <li
        className="flex items-start gap-3 text-[0.938rem] sm:text-base"
        style={{ color: '#2E192B', lineHeight: '1.72', letterSpacing: '0.01em' }}
    >
        <div
            className="w-[6px] h-[6px] rounded-full mt-[0.6em] flex-shrink-0"
            style={{
                background: 'linear-gradient(135deg, #977C89 0%, rgba(151,124,137,0.34) 100%)',
                boxShadow: '0 0 4px rgba(151,124,137,0.18)',
            }}
        />
        {text}
    </li>
);

/* ─── Section label — premium glass pill (6-layer GlassPanel at small scale) ── */
const SectionLabel = ({
    label,
    textStyle,
}: {
    icon?: LucideIcon;
    label: string;
    textStyle?: React.CSSProperties;
}) => (
    <div className="mb-5">
        {/* Frosted glass wrapper */}
        <div
            className="relative inline-flex items-center gap-2.5 pl-4 pr-5 py-2.5 rounded-xl overflow-hidden"
            style={{
                background:
                    'linear-gradient(148deg, rgba(255,255,255,0.68) 0%, rgba(248,241,235,0.52) 56%, rgba(243,232,219,0.46) 100%)',
                border: '0.5px solid rgba(255,255,255,0.60)',
                boxShadow: [
                    'inset 0 1px 0 rgba(255,255,255,0.88)',
                    'inset 0 -0.5px 0 rgba(206,163,120,0.06)',
                    '0 2px 8px -4px rgba(63,33,46,0.08)',
                    '0 0 0 0.5px rgba(206,163,120,0.06)',
                ].join(', '),
                backdropFilter: 'blur(20px) saturate(1.4)',
                WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
            }}
        >
            {/* L1: Champagne accent left bar */}
            <div
                className="absolute left-0 top-0 bottom-0 w-[2.5px] pointer-events-none"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(240,222,180,0.92) 0%, rgba(206,163,120,0.58) 60%, rgba(206,163,120,0.14) 100%)',
                    borderRadius: '4px 0 0 4px',
                }}
                aria-hidden="true"
            />
            {/* L4: Radial luminance bloom at left edge */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 0% 50%, rgba(255,253,250,0.46) 0%, transparent 62%)',
                }}
                aria-hidden="true"
            />
            {/* Label text */}
            <h4
                className="relative z-10 text-[0.75rem] font-bold uppercase"
                style={{
                    color: '#775262',
                    letterSpacing: '0.22em',
                    lineHeight: '1.2',
                    fontFamily: FONT_STACK,
                    ...textStyle,
                }}
            >
                {label}
            </h4>
            {/* L5: Right diamond accent */}
            <div
                className="relative z-10 w-[5px] h-[5px] rotate-45 rounded-[1px] flex-shrink-0"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(206,163,120,0.72) 0%, rgba(151,124,137,0.48) 100%)',
                    boxShadow: '0 0 4px rgba(206,163,120,0.22)',
                }}
                aria-hidden="true"
            />
        </div>
    </div>
);

/* ─── Section divider ──────────────────────────────────────────────────────── */
const SectionDivider = () => (
    <div className="relative h-px w-full">
        <div className="absolute inset-0" style={{ background: CHAMPAGNE_LINE }} />
        <div
            className="absolute inset-0 pointer-events-none"
            style={{
                boxShadow: '0 0 6px rgba(228,210,168,0.18)',
            }}
        />
    </div>
);

/* ─── Premium glass card (6-layer model) ───────────────────────────────────── */
const GlassCard = ({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) => (
    <motion.div className={`relative ${className}`} variants={fadeUp}>
        {/* L0: Ambient glow */}
        <div
            className="absolute -inset-px rounded-[1.125rem] pointer-events-none"
            style={{
                boxShadow: '0 0 24px -8px rgba(174,145,157,0.08)',
            }}
        />
        {/* L1: Gradient border shell */}
        <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{ background: CARD_BORDER, padding: '0.5px' }}
        />
        {/* L3: Frosted inner surface */}
        <div
            className="relative rounded-2xl overflow-hidden"
            style={{
                background: CARD_SURFACE,
                backdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                WebkitBackdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
                border: '0.5px solid rgba(255,255,255,0.46)',
                boxShadow:
                    '0 12px 28px -18px rgba(63,33,46,0.16), inset 0 1px 0 rgba(255,255,255,0.84), inset 0 -0.5px 0 rgba(206,163,120,0.06)',
            }}
        >
            {/* L4: Inner luminance wash */}
            <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                    background:
                        'linear-gradient(162deg, rgba(255,255,255,0.56) 0%, rgba(255,255,255,0.10) 38%, rgba(228,221,226,0.08) 62%, rgba(245,237,228,0.22) 100%)',
                }}
            />
            {/* L5: Radial apex bloom */}
            <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 22% 0%, rgba(255,255,255,0.54) 0%, transparent 48%), radial-gradient(ellipse at 82% 100%, rgba(228,221,226,0.12) 0%, transparent 38%)',
                }}
            />
            <div className="relative z-10">{children}</div>
        </div>
    </motion.div>
);

/* ═══════════════════════════════════════════════════════════════════════════════
   STAFF MODAL — main component
   ═══════════════════════════════════════════════════════════════════════════════ */
export const StaffModal = ({
    selectedItem,
    onClose,
    originRect = null,
    open: openProp,
}: StaffModalProps) => {
    const { t } = useTranslation();
    // useSyncExternalStore: returns false on server, true synchronously on first client render —
    // eliminates the useState(false)+useEffect tick that delayed portal creation.
    const mounted = useSyncExternalStore(
        (_cb) => () => {},
        () => true,
        () => false
    );
    const resolvedOpen = openProp !== undefined ? openProp : !!selectedItem;
    const [showCertifications, setShowCertifications] = useState(false);
    const [rotatingImages, setRotatingImages] = useState<string[]>([]);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    // Lazy initialiser: reads actual viewport on first CSR render so the
    // tap-origin calculations are correct even before the resize effect fires.
    const [viewportSize, setViewportSize] = useState(() => {
        if (typeof window === 'undefined') return { width: 0, height: 0 };
        return { width: window.innerWidth, height: window.innerHeight };
    });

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
        const updateViewportSize = () => {
            setViewportSize({
                width: window.innerWidth || 0,
                height: window.innerHeight || 0,
            });
        };
        updateViewportSize();
        window.addEventListener('resize', updateViewportSize);
        window.addEventListener('orientationchange', updateViewportSize);
        return () => {
            window.removeEventListener('resize', updateViewportSize);
            window.removeEventListener('orientationchange', updateViewportSize);
        };
    }, []);

    useEffect(() => {
        // Guard on resolvedOpen so cleanup fires when the modal closes even while the
        // warm-standby selectedItem prop (selectedItem={staff ?? lastRef.current}) is
        // still non-null — otherwise the body scroll lock would never be released on mobile.
        if (!resolvedOpen || !selectedItem) return;
        const body = document.body;
        const scrollY = window.scrollY;
        const previousBodyOverflow = body.style.overflow;
        const previousBodyOverscrollBehavior = body.style.overscrollBehavior;
        const previousPaddingRight = body.style.paddingRight;

        // Only use position:fixed on iOS touch devices (prevents bounce-scroll bleed-through).
        // On desktop Chrome/Firefox/Safari, overflow:hidden on body is sufficient and does NOT
        // reset window.scrollY to 0 the way iOS position:fixed does.
        //
        // IMPORTANT — do NOT set html.overflow or body.touchAction:
        //   • html.overflow:hidden intercepts bubbled wheel events on desktop Firefox/Chrome and
        //     kills scrolling inside the modal's overflow-y-auto scroll container.
        //   • body.touchAction:none cascades to all descendants (touch-action is computed by
        //     intersecting every ancestor's value), breaking trackpad scroll on macOS
        //     Safari/Chrome and touch scroll on Android inside the modal.
        //   Instead, body.overscrollBehavior:none only applies to the body element itself,
        //   preventing Android pull-to-refresh / iOS rubber-band on the background without
        //   affecting descendant scrollable areas.
        const isIOSTouch =
            typeof navigator !== 'undefined' &&
            (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

        let previousBodyPosition = '';
        let previousBodyTop = '';
        let previousBodyWidth = '';

        body.style.overflow = 'hidden';
        // overscrollBehavior:none prevents pull-to-refresh / bounce on Android without
        // cascading to children (unlike touchAction:none which would cascade).
        body.style.overscrollBehavior = 'none';

        if (isIOSTouch) {
            previousBodyPosition = body.style.position;
            previousBodyTop = body.style.top;
            previousBodyWidth = body.style.width;
            body.style.position = 'fixed';
            body.style.top = `-${scrollY}px`;
            body.style.width = '100%';
        } else {
            // Compensate for scrollbar disappearing on desktop so layout doesn't jump.
            const scrollbarGutter = window.innerWidth - document.documentElement.clientWidth;
            if (scrollbarGutter > 0) {
                body.style.paddingRight = `${scrollbarGutter}px`;
            }
        }

        return () => {
            body.style.overflow = previousBodyOverflow;
            body.style.overscrollBehavior = previousBodyOverscrollBehavior;
            body.style.paddingRight = previousPaddingRight;
            if (isIOSTouch) {
                body.style.position = previousBodyPosition;
                body.style.top = previousBodyTop;
                body.style.width = previousBodyWidth;
                window.scrollTo(0, scrollY);
            }
        };
    }, [resolvedOpen, selectedItem]);

    // Keyboard handler is intentionally separate from the scroll-lock effect so that
    // changes to handleEsc (e.g. when showCertifications toggles) do not tear down
    // and recreate the body scroll lock, which would cause a visible scroll-position
    // reset mid-session on iOS.
    useEffect(() => {
        if (!resolvedOpen || !selectedItem) return;
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [resolvedOpen, selectedItem, handleEsc]);

    useEffect(() => {
        if (!selectedItem || !scrollContainerRef.current) return;
        const el = scrollContainerRef.current;
        el.scrollTop = 0;
        requestAnimationFrame(() => {
            if (el) el.scrollTop = 0;
        });
        const raf2 = requestAnimationFrame(() => {
            if (el) el.scrollTop = 0;
        });
        return () => cancelAnimationFrame(raf2);
    }, [selectedItem]);

    if (!mounted || !selectedItem) return null;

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

    const isMobileViewport = viewportSize.width > 0 && viewportSize.width < 640;

    // Prefer the viewport snapshot captured at tap time so the initial animation
    // values are always consistent with the originRect coordinates — regardless of
    // any subsequent resize / orientation-change events.
    const snapVpW = originRect?.vpWidth ?? viewportSize.width;
    const snapVpH = originRect?.vpHeight ?? viewportSize.height;

    // Require a valid viewport snapshot alongside the originRect so all three
    // values are coherent. Falls back to false when navigating directly via URL.
    const shouldUseTapOrigin = Boolean(
        isMobileViewport && originRect && snapVpW > 0 && snapVpH > 0
    );

    const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

    // x/y DISPLACEMENT IS INTENTIONALLY REMOVED FOR MOBILE.
    //
    // The modal always lands at the very top of the screen on mobile (items-start).
    // Displacing by (imageCenter − vpMidpoint) produces negative Y values whenever
    // the card appears in the upper half of the visible viewport — which is exactly
    // where lower-row cards sit after the user has scrolled down to see them.
    // A negative Y starting offset pushes the modal ABOVE the viewport (not visible)
    // and it only animates into view from above, which the user perceives as the
    // modal opening "higher than the card".
    //
    // Instead, use a safe constant upward slide (+28 px below final resting position)
    // that is ALWAYS visible regardless of which card was tapped.  The "anchored to
    // the card" feeling is preserved exclusively via originX / originY on the scale
    // transform — making the card grow from the correct screen quadrant without
    // any risk of clipping or off-screen starting positions.
    const modalInitialX = 0;
    const modalInitialY = isMobileViewport ? 28 : 0;

    // Scale transform origin: fraction of the modal surface that corresponds to
    // the tapped image's screen position.  This makes the modal visually "grow
    // from" the direction of the card without displacing it off-screen.
    const tapOriginX =
        shouldUseTapOrigin && originRect
            ? clamp((originRect.left + originRect.width / 2) / snapVpW, 0.08, 0.92)
            : 0.5;
    const tapOriginY =
        shouldUseTapOrigin && originRect
            ? clamp((originRect.top + originRect.height / 2) / snapVpH, 0.08, 0.92)
            : 0.5;

    return createPortal(
        <AnimatePresence>
            {resolvedOpen && (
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
                    transition={{ duration: 0.32, ease: 'easeOut' }}
                >
                    {/* ── L0: Backdrop — cinematic plum vignette ── */}
                    <div
                        data-testid="staff-modal-backdrop"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(ellipse at 50% 28%, rgba(63,33,46,0.78) 0%, rgba(18,8,14,0.93) 100%)',
                            backdropFilter: 'blur(14px) saturate(1.2)',
                            WebkitBackdropFilter: 'blur(14px) saturate(1.2)',
                        }}
                    />
                    {/* Ambient light halos */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: [
                                'radial-gradient(ellipse at 14% 12%, rgba(174,145,157,0.10) 0%, transparent 38%)',
                                'radial-gradient(ellipse at 86% 84%, rgba(134,104,119,0.08) 0%, transparent 36%)',
                                'radial-gradient(ellipse at 50% 100%, rgba(206,163,120,0.05) 0%, transparent 30%)',
                                'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.03) 0%, transparent 24%)',
                            ].join(', '),
                        }}
                    />

                    {/* ── Scroll container + centering wrapper ── */}
                    <div
                        ref={scrollContainerRef}
                        data-testid="staff-modal-scroll-container"
                        className="absolute inset-0 overflow-y-auto overscroll-contain"
                        onClick={onClose}
                        style={{ touchAction: 'pan-y' }}
                    >
                        <div
                            data-testid="staff-modal-centering-wrapper"
                            className="flex min-h-full items-start sm:items-center justify-center p-3 sm:p-5 lg:p-8"
                            style={
                                {
                                    paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
                                    paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                                } as React.CSSProperties
                            }
                        >
                            {/* ════════════════════════════════════════════════
                            MODAL CONTAINER — 6-layer glass architecture
                        ════════════════════════════════════════════════ */}
                            <motion.div
                                data-testid="staff-modal-container"
                                initial={{
                                    opacity: 0,
                                    scale: shouldUseTapOrigin ? 0.82 : 0.96,
                                    x: modalInitialX,
                                    y: modalInitialY,
                                }}
                                animate={{
                                    opacity: 1,
                                    scale: 1,
                                    x: 0,
                                    y: 0,
                                    transition: {
                                        duration: shouldUseTapOrigin ? 0.44 : 0.5,
                                        ease: heroEase,
                                    },
                                }}
                                exit={{
                                    opacity: 0,
                                    scale: 0.98,
                                    y: 12,
                                    transition: { duration: 0.24, ease: 'easeOut' },
                                }}
                                className="relative w-full max-w-5xl flex flex-col rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    // Transform origin makes scale expand FROM the tapped image direction.
                                    originX: tapOriginX,
                                    originY: tapOriginY,
                                    willChange: 'transform, opacity',
                                    WebkitBackfaceVisibility: 'hidden',
                                    backfaceVisibility: 'hidden',
                                    // Height constraints declared directly as inline style (NOT via a
                                    // <style> block) so they are applied deterministically in both dev
                                    // and production builds.  React 19 + Next.js production builds can
                                    // hoist / deduplicate portal-injected <style> tags, causing
                                    // selector-based rules like max-height to be silently dropped.
                                    minHeight: 'min(560px, 90vh)',
                                    // On mobile viewports the modal should expand freely (full-page
                                    // sheet feel); max-height is only needed on sm+ where the modal
                                    // floats as a centred overlay inside the viewport.
                                    ...(isMobileViewport ? {} : { maxHeight: '92vh' }),
                                }}
                            >
                                {/* L0: Ambient glow halo */}
                                <div
                                    className="absolute -inset-1 rounded-[2.25rem] sm:rounded-[2.75rem] pointer-events-none"
                                    style={{
                                        boxShadow: [
                                            '0 0 80px -20px rgba(174,145,157,0.18)',
                                            '0 0 160px -40px rgba(63,33,46,0.10)',
                                        ].join(', '),
                                    }}
                                />

                                {/* L1: Gradient border shell */}
                                <div
                                    className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] pointer-events-none"
                                    style={{ background: MODAL_BORDER, padding: '1px' }}
                                />

                                {/* L2: Outer edge — 0.5px white translucent */}
                                <div
                                    className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] pointer-events-none"
                                    style={{
                                        boxShadow: [
                                            '0 64px 128px -28px rgba(63,33,46,0.56)',
                                            '0 20px 48px -14px rgba(63,33,46,0.28)',
                                            '0 0 0 0.5px rgba(255,255,255,0.18)',
                                            'inset 0 0.5px 0 rgba(255,255,255,0.32)',
                                        ].join(', '),
                                    }}
                                />

                                {/* L3: Main frosted glass surface */}
                                <div
                                    className="relative flex flex-col min-h-0 flex-1 rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden"
                                    style={{
                                        background: MODAL_SURFACE,
                                        backdropFilter:
                                            'blur(48px) saturate(1.22) brightness(1.01)',
                                        WebkitBackdropFilter:
                                            'blur(48px) saturate(1.22) brightness(1.01)',
                                    }}
                                >
                                    {/* L4: Inner luminance wash */}
                                    <div
                                        className="absolute inset-0 pointer-events-none z-0"
                                        style={{
                                            background:
                                                'linear-gradient(162deg, rgba(255,255,255,0.64) 0%, rgba(255,255,255,0.12) 34%, rgba(228,221,226,0.08) 62%, rgba(245,237,228,0.24) 100%)',
                                        }}
                                    />
                                    {/* L5: Radial apex highlight */}
                                    <div
                                        className="absolute inset-0 pointer-events-none z-0"
                                        style={{
                                            background: [
                                                'radial-gradient(ellipse at 26% 0%, rgba(255,255,255,0.68) 0%, transparent 42%)',
                                                'radial-gradient(ellipse at 78% 100%, rgba(206,163,120,0.08) 0%, transparent 38%)',
                                            ].join(', '),
                                        }}
                                    />
                                    {/* Inner glow rim (soft depth simulation) */}
                                    <div
                                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] pointer-events-none z-0"
                                        style={{
                                            boxShadow: [
                                                'inset 0 1px 0 rgba(255,255,255,0.88)',
                                                'inset 0 -1px 0 rgba(206,163,120,0.06)',
                                                'inset 1px 0 0 rgba(255,255,255,0.28)',
                                                'inset -1px 0 0 rgba(255,255,255,0.28)',
                                            ].join(', '),
                                        }}
                                    />

                                    {/* Champagne top bar */}
                                    <div
                                        className="absolute top-0 left-0 right-0 h-[1.5px] z-20 pointer-events-none"
                                        style={{ background: CHAMPAGNE_LINE_TOP }}
                                    />

                                    {/* ── Close button ── */}
                                    <motion.button
                                        onClick={onClose}
                                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center justify-center w-10 h-10 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 transition-all duration-200 ease-in-out"
                                        style={
                                            {
                                                background:
                                                    'linear-gradient(138deg, rgba(174,145,157,0.16) 0%, rgba(134,104,119,0.08) 100%)',
                                                backdropFilter: 'blur(16px) saturate(1.3)',
                                                WebkitBackdropFilter: 'blur(16px) saturate(1.3)',
                                                border: '0.5px solid rgba(255,255,255,0.40)',
                                                boxShadow:
                                                    'inset 0 1px 0 rgba(255,255,255,0.52), 0 2px 8px -4px rgba(63,33,46,0.12)',
                                                focusRingColor: '#977C89',
                                            } as React.CSSProperties
                                        }
                                        whileHover={{ scale: 1.06 }}
                                        whileTap={{ scale: 0.94 }}
                                        transition={{ duration: 0.16 }}
                                        aria-label={t('buttons.close', 'Close')}
                                    >
                                        <X
                                            size={15}
                                            style={{ color: '#5B3B4A' }}
                                            strokeWidth={2.2}
                                        />
                                    </motion.button>

                                    {/* ════════════════════════════════════════════
                                    SCROLLABLE CONTENT
                                ════════════════════════════════════════════ */}
                                    <div
                                        className="overflow-y-auto flex-1 min-h-0 overscroll-contain relative z-10"
                                        style={{
                                            scrollbarWidth: 'thin',
                                            scrollbarColor: 'rgba(151,124,137,0.30) transparent',
                                        }}
                                    >
                                        {/* ── PROFILE HEADER CARD ── */}
                                        <motion.div
                                            className="mx-4 sm:mx-6 lg:mx-8 mt-6 sm:mt-8 mb-0 rounded-2xl sm:rounded-3xl overflow-hidden relative"
                                            initial={{ opacity: 0, y: 18 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.52,
                                                ease: heroEase,
                                                delay: 0.06,
                                            }}
                                            style={{
                                                background: HEADER_SURFACE,
                                                backdropFilter: 'blur(32px) saturate(1.45)',
                                                WebkitBackdropFilter: 'blur(32px) saturate(1.45)',
                                                border: '0.5px solid rgba(255,255,255,0.50)',
                                                boxShadow: [
                                                    '0 10px 28px -14px rgba(63,33,46,0.12)',
                                                    'inset 0 1px 0 rgba(255,255,255,0.88)',
                                                    'inset 0 -0.5px 0 rgba(206,163,120,0.06)',
                                                ].join(', '),
                                            }}
                                        >
                                            {/* Header gradient border shimmer */}
                                            <div
                                                className="absolute inset-0 rounded-2xl sm:rounded-3xl pointer-events-none"
                                                style={{
                                                    background: CARD_BORDER,
                                                    padding: '0.5px',
                                                    opacity: 0.6,
                                                }}
                                            />
                                            {/* Header inner luminance */}
                                            <div
                                                className="absolute inset-0 pointer-events-none"
                                                style={{
                                                    background:
                                                        'radial-gradient(ellipse at 60% 0%, rgba(255,255,255,0.48) 0%, transparent 52%)',
                                                }}
                                            />
                                            {/* Top champagne accent line */}
                                            <div
                                                className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                                                style={{ background: CHAMPAGNE_LINE_TOP }}
                                            />

                                            <div className="relative flex flex-col sm:flex-row gap-0">
                                                {/* Left — Photo */}
                                                {(rotatingImages.length > 0 ||
                                                    selectedItem.image) && (
                                                    <div className="sm:w-[224px] lg:w-[264px] flex-shrink-0">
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
                                                                        sizes="(max-width: 640px) 100vw, 264px"
                                                                        style={{
                                                                            objectPosition:
                                                                                '50% 15%',
                                                                        }}
                                                                        criticalVisual
                                                                    />
                                                                </SharedElement>
                                                            ) : null}
                                                            {/* Photo fade-right on desktop */}
                                                            <div
                                                                className="absolute inset-y-0 right-0 w-14 hidden sm:block pointer-events-none"
                                                                style={{
                                                                    background:
                                                                        'linear-gradient(90deg, transparent 0%, rgba(252,248,242,0.88) 100%)',
                                                                }}
                                                            />
                                                            {/* Photo fade-bottom on mobile */}
                                                            <div
                                                                className="absolute inset-x-0 bottom-0 h-14 sm:hidden pointer-events-none"
                                                                style={{
                                                                    background:
                                                                        'linear-gradient(180deg, transparent 0%, rgba(252,248,242,0.88) 100%)',
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Right — Identity */}
                                                <div className="flex-1 min-w-0 px-6 sm:px-8 pt-6 sm:pt-8 pb-6 sm:pb-8 flex flex-col justify-center gap-5">
                                                    {/* Name + role */}
                                                    <div>
                                                        <h2
                                                            className="amc-staff-name text-3xl sm:text-4xl lg:text-[2.75rem] font-bold pr-12"
                                                            style={{
                                                                color: '#3F212E',
                                                                fontFamily: FONT_STACK,
                                                                lineHeight: '1.16',
                                                                letterSpacing: '-0.01em',
                                                            }}
                                                        >
                                                            {selectedItem.name}
                                                        </h2>
                                                        <p
                                                            className="amc-staff-name mt-2.5 text-base sm:text-lg font-medium"
                                                            style={{
                                                                color: 'rgba(46,25,43,0.62)',
                                                                fontFamily: FONT_STACK,
                                                                lineHeight: '1.44',
                                                                letterSpacing: '0.02em',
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
                                                                    'linear-gradient(90deg, transparent 0%, rgba(206,185,148,0.68) 100%)',
                                                            }}
                                                        />
                                                        <div
                                                            className="w-1 h-1 rounded-full mx-2 flex-shrink-0"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(135deg, rgba(240,222,180,0.92) 0%, rgba(206,185,148,0.66) 100%)',
                                                                boxShadow:
                                                                    '0 0 5px rgba(228,210,168,0.52)',
                                                            }}
                                                        />
                                                        <div
                                                            className="h-px w-24 sm:w-40"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(90deg, rgba(228,210,168,0.72) 0%, rgba(206,185,148,0.28) 60%, transparent 100%)',
                                                            }}
                                                        />
                                                    </div>

                                                    {/* Quick badges row */}
                                                    <div className="flex flex-wrap items-center gap-2.5">
                                                        {selectedItem.yearsOfExperience != null &&
                                                            selectedItem.yearsOfExperience > 0 && (
                                                                <MetricPill
                                                                    icon={Clock}
                                                                    value={`${selectedItem.yearsOfExperience}+`}
                                                                    label={t(
                                                                        'staff.modal.yearsExp',
                                                                        'yrs exp.'
                                                                    )}
                                                                />
                                                            )}
                                                        {totalSurgeries != null &&
                                                            totalSurgeries > 0 && (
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
                                                        <div className="flex flex-wrap gap-2">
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
                                            style={{ fontFamily: FONT_STACK }}
                                        >
                                            {/* Bio */}
                                            {selectedItem.bio && (
                                                <motion.div variants={fadeUp}>
                                                    <p
                                                        className="text-[0.938rem] sm:text-base whitespace-pre-wrap"
                                                        style={{
                                                            color: '#2E192B',
                                                            lineHeight: '1.88',
                                                            letterSpacing: '0.01em',
                                                        }}
                                                    >
                                                        {selectedItem.bio}
                                                    </p>
                                                </motion.div>
                                            )}

                                            {hasExtendedProfile && (
                                                <>
                                                    {selectedItem.bio && (
                                                        <motion.div
                                                            variants={fadeUp}
                                                            className="py-1"
                                                        >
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
                                                                            'radial-gradient(ellipse at 12% 4%, rgba(255,255,255,0.52) 0%, transparent 46%), radial-gradient(ellipse at 86% 100%, rgba(206,163,120,0.12) 0%, transparent 42%)',
                                                                    }}
                                                                />
                                                                <SectionLabel
                                                                    icon={Sparkles}
                                                                    label={t(
                                                                        'staff.modal.specializations',
                                                                        'Specializations'
                                                                    )}
                                                                    textStyle={{
                                                                        fontFamily: FONT_STACK,
                                                                    }}
                                                                />
                                                                <div
                                                                    className="relative z-10 rounded-2xl p-3.5 sm:p-4"
                                                                    style={{
                                                                        background:
                                                                            'linear-gradient(148deg, rgba(255,255,255,0.48) 0%, rgba(247,241,235,0.32) 100%)',
                                                                        border: '0.5px solid rgba(255,255,255,0.52)',
                                                                        boxShadow:
                                                                            'inset 0 1px 0 rgba(255,255,255,0.78), 0 8px 20px -14px rgba(63,33,46,0.18)',
                                                                    }}
                                                                >
                                                                    <ul
                                                                        className="flex flex-wrap gap-2.5"
                                                                        aria-label={t(
                                                                            'staff.modal.specializations',
                                                                            'Specializations'
                                                                        )}
                                                                    >
                                                                        {specializations.map(
                                                                            (spec, index) => (
                                                                                <li
                                                                                    key={`spec-${spec}-${index}`}
                                                                                >
                                                                                    <SpecTag
                                                                                        label={spec}
                                                                                    />
                                                                                </li>
                                                                            )
                                                                        )}
                                                                    </ul>
                                                                </div>
                                                            </div>
                                                        </GlassCard>
                                                    )}

                                                    {/* Top Skills + Patient Style */}
                                                    {(topSkills || patientStyle) && (
                                                        <div className="flex flex-col gap-4">
                                                            {topSkills && (
                                                                <GlassCard>
                                                                    <div className="p-5 sm:p-6">
                                                                        <SectionLabel
                                                                            icon={Star}
                                                                            label={t(
                                                                                'staff.modal.topSkills',
                                                                                'Top Skills'
                                                                            )}
                                                                        />
                                                                        {topSkills.includes(
                                                                            '\n'
                                                                        ) ? (
                                                                            <ul className="space-y-2">
                                                                                {topSkills
                                                                                    .split('\n')
                                                                                    .filter(Boolean)
                                                                                    .map(
                                                                                        (
                                                                                            skill,
                                                                                            i
                                                                                        ) => (
                                                                                            <BulletRow
                                                                                                key={`skill-${i}`}
                                                                                                text={skill.trim()}
                                                                                            />
                                                                                        )
                                                                                    )}
                                                                            </ul>
                                                                        ) : (
                                                                            <p
                                                                                className="text-sm sm:text-[0.938rem] whitespace-pre-wrap"
                                                                                style={{
                                                                                    color: '#2E192B',
                                                                                    lineHeight:
                                                                                        '1.76',
                                                                                    letterSpacing:
                                                                                        '0.01em',
                                                                                }}
                                                                            >
                                                                                {topSkills}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </GlassCard>
                                                            )}
                                                            {patientStyle && (
                                                                <GlassCard>
                                                                    <div className="p-5 sm:p-6">
                                                                        <SectionLabel
                                                                            icon={Users}
                                                                            label={t(
                                                                                'staff.modal.patientStyle',
                                                                                'Patient Approach'
                                                                            )}
                                                                        />
                                                                        {patientStyle.includes(
                                                                            '\n'
                                                                        ) ? (
                                                                            <ul className="space-y-2">
                                                                                {patientStyle
                                                                                    .split('\n')
                                                                                    .filter(Boolean)
                                                                                    .map(
                                                                                        (
                                                                                            line,
                                                                                            i
                                                                                        ) => (
                                                                                            <BulletRow
                                                                                                key={`ps-${i}`}
                                                                                                text={line.trim()}
                                                                                            />
                                                                                        )
                                                                                    )}
                                                                            </ul>
                                                                        ) : (
                                                                            <p
                                                                                className="text-sm sm:text-[0.938rem] whitespace-pre-wrap"
                                                                                style={{
                                                                                    color: '#2E192B',
                                                                                    lineHeight:
                                                                                        '1.76',
                                                                                    letterSpacing:
                                                                                        '0.01em',
                                                                                }}
                                                                            >
                                                                                {patientStyle}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </GlassCard>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Groups & Clubs + Best Procedures */}
                                                    {(groupsClubs.length > 0 ||
                                                        bestProcedures.length > 0) && (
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
                                                                            {groupsClubs.map(
                                                                                (group, index) => (
                                                                                    <span
                                                                                        key={`group-${group}-${index}`}
                                                                                        className="px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ease-in-out"
                                                                                        style={{
                                                                                            background:
                                                                                                INSET_SURFACE,
                                                                                            border: '0.5px solid rgba(255,255,255,0.48)',
                                                                                            boxShadow:
                                                                                                'inset 0 1px 0 rgba(255,255,255,0.68), 0 1px 4px -2px rgba(63,33,46,0.08)',
                                                                                            color: '#3F212E',
                                                                                            lineHeight:
                                                                                                '1.5',
                                                                                            letterSpacing:
                                                                                                '0.01em',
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
                                                                <GlassCard>
                                                                    <div className="p-5 sm:p-6 h-full">
                                                                        <SectionLabel
                                                                            icon={Briefcase}
                                                                            label={t(
                                                                                'staff.modal.bestProcedures',
                                                                                'Signature Procedures'
                                                                            )}
                                                                        />
                                                                        <ul className="space-y-2.5">
                                                                            {bestProcedures.map(
                                                                                (
                                                                                    procedure,
                                                                                    index
                                                                                ) => (
                                                                                    <BulletRow
                                                                                        key={`proc-${procedure}-${index}`}
                                                                                        text={
                                                                                            procedure
                                                                                        }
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
                                                                    className="text-sm sm:text-[0.938rem] whitespace-pre-wrap"
                                                                    style={{
                                                                        color: '#2E192B',
                                                                        lineHeight: '1.76',
                                                                        letterSpacing: '0.01em',
                                                                    }}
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
                                                                <ul className="space-y-2.5">
                                                                    {specializedRoles.map(
                                                                        (role, index) => (
                                                                            <BulletRow
                                                                                key={`role-${role}-${index}`}
                                                                                text={role}
                                                                            />
                                                                        )
                                                                    )}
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
                                                                    {certifications.map(
                                                                        (cert, index) => (
                                                                            <div
                                                                                key={`cert-${cert.name}-${cert.year ?? 'na'}-${cert.institution ?? 'na'}-${index}`}
                                                                                className="flex items-start gap-3.5 p-4 rounded-xl transition-all duration-200 ease-in-out"
                                                                                style={{
                                                                                    background:
                                                                                        INSET_SURFACE,
                                                                                    border: '0.5px solid rgba(255,255,255,0.48)',
                                                                                    boxShadow:
                                                                                        'inset 0 1px 0 rgba(255,255,255,0.68), 0 2px 6px -3px rgba(63,33,46,0.06)',
                                                                                }}
                                                                            >
                                                                                <Award
                                                                                    className="w-4 h-4 mt-[3px] flex-shrink-0"
                                                                                    style={{
                                                                                        color: '#866877',
                                                                                    }}
                                                                                />
                                                                                <div className="min-w-0">
                                                                                    <p
                                                                                        className="text-sm font-semibold"
                                                                                        style={{
                                                                                            color: '#3F212E',
                                                                                            lineHeight:
                                                                                                '1.44',
                                                                                            letterSpacing:
                                                                                                '0.01em',
                                                                                        }}
                                                                                    >
                                                                                        {cert.name}
                                                                                    </p>
                                                                                    {(cert.year ||
                                                                                        cert.institution) && (
                                                                                        <p
                                                                                            className="text-xs mt-1"
                                                                                            style={{
                                                                                                color: 'rgba(46,25,43,0.52)',
                                                                                                lineHeight:
                                                                                                    '1.5',
                                                                                                letterSpacing:
                                                                                                    '0.02em',
                                                                                            }}
                                                                                        >
                                                                                            {[
                                                                                                cert.institution,
                                                                                                cert.year,
                                                                                            ]
                                                                                                .filter(
                                                                                                    Boolean
                                                                                                )
                                                                                                .join(
                                                                                                    ' \u00B7 '
                                                                                                )}
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        )
                                                                    )}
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
                                                                            <p
                                                                                key={`ach-${achievement}-${index}`}
                                                                                className="text-sm sm:text-[0.938rem]"
                                                                                style={{
                                                                                    color: '#2E192B',
                                                                                    lineHeight:
                                                                                        '1.72',
                                                                                    letterSpacing:
                                                                                        '0.01em',
                                                                                }}
                                                                            >
                                                                                {achievement}
                                                                            </p>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </GlassCard>
                                                    )}
                                                </>
                                            )}

                                            {/* Bottom spacer */}
                                            <div className="h-2" />
                                        </motion.div>
                                    </div>

                                    {/* ════════════════════════════════════════════
                                    STICKY FOOTER ACTION BAR
                                ════════════════════════════════════════════ */}
                                    <div
                                        className="relative z-20 flex-shrink-0"
                                        style={{
                                            background:
                                                'linear-gradient(180deg, rgba(252,248,242,0.0) 0%, rgba(252,248,242,0.94) 24%, rgba(252,248,242,1.0) 100%)',
                                        }}
                                    >
                                        <div
                                            className="mx-4 sm:mx-6 lg:mx-8 h-px"
                                            style={{ background: CHAMPAGNE_LINE }}
                                        />

                                        <motion.div
                                            className="flex flex-wrap items-center gap-3 px-4 sm:px-6 lg:px-8 py-4 sm:py-5"
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                delay: 0.38,
                                                duration: 0.38,
                                                ease: 'easeOut',
                                            }}
                                        >
                                            {selectedItem.id && (
                                                <button
                                                    onClick={() => setShowCertifications(true)}
                                                    className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ease-in-out hover:translate-y-[-1px] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                                    style={{
                                                        background:
                                                            'linear-gradient(138deg, rgba(151,124,137,0.12) 0%, rgba(174,145,157,0.06) 100%)',
                                                        border: '0.5px solid rgba(151,124,137,0.22)',
                                                        boxShadow:
                                                            'inset 0 1px 0 rgba(255,255,255,0.56), 0 2px 8px -4px rgba(63,33,46,0.10)',
                                                        backdropFilter: 'blur(12px)',
                                                        WebkitBackdropFilter: 'blur(12px)',
                                                        color: '#3F212E',
                                                        letterSpacing: '0.04em',
                                                        lineHeight: '1.4',
                                                    }}
                                                >
                                                    <Award
                                                        className="w-3.5 h-3.5"
                                                        style={{ color: '#866877' }}
                                                    />
                                                    {t(
                                                        'staff.viewCertifications',
                                                        'View Certifications'
                                                    )}
                                                    <ChevronRight className="w-3.5 h-3.5 ml-0.5 opacity-45" />
                                                </button>
                                            )}

                                            <button
                                                onClick={onClose}
                                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold ml-auto transition-all duration-200 ease-in-out hover:translate-y-[-1px] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                                style={{
                                                    background:
                                                        'linear-gradient(138deg, #5B3B4A 0%, #3F212E 100%)',
                                                    color: 'rgba(245,240,237,0.96)',
                                                    boxShadow: [
                                                        '0 4px 16px rgba(63,33,46,0.26)',
                                                        'inset 0 1px 0 rgba(255,255,255,0.08)',
                                                        'inset 0 -0.5px 0 rgba(0,0,0,0.12)',
                                                    ].join(', '),
                                                    letterSpacing: '0.06em',
                                                    lineHeight: '1.4',
                                                }}
                                            >
                                                {t('buttons.close', 'Close')}
                                            </button>
                                        </motion.div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </motion.div>
            )}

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
                [data-bp='team-modal'] .amc-staff-name {
                    color: #3F212E !important;
                    -webkit-text-fill-color: #3F212E !important;
                    background: none !important;
                    background-image: none !important;
                    -webkit-background-clip: border-box !important;
                    background-clip: border-box !important;
                    text-shadow: none !important;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar {
                    width: 3px;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-track {
                    background: transparent;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-thumb {
                    background: rgba(151, 124, 137, 0.28);
                    border-radius: 2px;
                }
                [data-bp='team-modal'] ::-webkit-scrollbar-thumb:hover {
                    background: rgba(151, 124, 137, 0.48);
                }
                @media (prefers-reduced-motion: reduce) {
                    [data-bp='team-modal'] * {
                        animation-duration: 0.01ms !important;
                        transition-duration: 0.01ms !important;
                    }
                }
                [data-bp='team-modal'] .overflow-y-auto {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(151,124,137,0.28) transparent;
                }
            `}</style>
        </AnimatePresence>,
        document.body
    );
};
