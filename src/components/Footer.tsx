'use client';

import { Mail, MapPin, Phone, Smartphone, Clock } from 'lucide-react';
import { Facebook, Instagram } from './icons/BrandIcons';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { memo, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';

interface FooterProps {
    year?: number;
}

/* ── Animation presets ────────────────────────────────────────── */
const FADE_UP = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
};
const STAGGER = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07 } },
};
const EASE = [0.22, 1, 0.36, 1] as const;

/* ── Design tokens (local aliases for maintainability) ────────── */
const T = {
    champagne: 'var(--beige-richest-hex,#cea277)',
    champagneHex: '#cea277',
    plumDeep: 'var(--brand-plum-deep,#775262)',
    plumDarker: 'var(--brand-plum-darker,#3f212e)',
    borderGlass: 'var(--border-glass,rgba(206,163,120,0.18))',
    borderGlassStrong: 'var(--border-glass-strong,rgba(206,163,120,0.38))',
    panelBgStart: 'var(--panel-bg-start,rgba(255,253,250,0.82))',
    panelBgMid: 'var(--panel-bg-mid,rgba(252,248,242,0.78))',
    panelBgEnd: 'var(--panel-bg-end,rgba(250,245,238,0.74))',
} as const;

/* ── Reusable sub-components ──────────────────────────────────── */
function SocialIcon({
    href,
    label,
    children,
}: {
    href: string;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="group/s relative w-10 h-10 rounded-full flex items-center justify-center
                       transition-all duration-300 ease-out focus-visible:outline-none
                       focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)]/60
                       focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
            style={{
                background: 'rgba(255,255,255,0.42)',
                border: '1px solid ' + T.borderGlass,
                backdropFilter: 'blur(8px)',
                boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset',
            }}
            onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.62)';
                (e.currentTarget as HTMLAnchorElement).style.border =
                    '1px solid ' + T.borderGlassStrong;
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                    '0 0 12px rgba(206,162,119,0.22), 0 1px 0 rgba(255,255,255,0.8) inset';
            }}
            onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.42)';
                (e.currentTarget as HTMLAnchorElement).style.border = '1px solid ' + T.borderGlass;
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                    '0 1px 0 rgba(255,255,255,0.7) inset';
            }}
        >
            {/* dark-mode overlay */}
            <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full opacity-0 dark:opacity-100 pointer-events-none"
                style={{
                    background: 'rgba(46,25,43,0.25)',
                    border: '1px solid rgba(206,162,119,0.22)',
                }}
            />
            <span className="relative text-slate-500 dark:text-slate-400 group-hover/s:text-[var(--beige-richest-hex,#cea277)] transition-colors duration-300">
                {children}
            </span>
        </a>
    );
}

function FooterHeading({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="relative inline-block text-xs font-semibold uppercase tracking-[0.25em] text-slate-700 dark:text-[var(--beige-richest-hex,#cea277)] mb-6 lg:mb-7">
            {children}
            {/* Champagne accent underline */}
            <span
                aria-hidden="true"
                className="absolute -bottom-1.5 left-0 h-px"
                style={{
                    width: '2rem',
                    background: `linear-gradient(90deg, ${T.champagne} 0%, transparent 100%)`,
                    opacity: 0.5,
                }}
            />
        </h3>
    );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
    return (
        <li>
            <TransitionLink
                to={to}
                className="group/l relative inline-flex items-center text-[13px] text-slate-500 dark:text-slate-400
                           hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white
                           transition-colors duration-300 py-0.5
                           focus-visible:outline-none focus-visible:rounded-sm
                           focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)]/50"
            >
                <span
                    aria-hidden="true"
                    className="absolute left-0 bottom-0 w-0 h-px group-hover/l:w-full transition-all duration-500"
                    style={{ background: `linear-gradient(90deg, ${T.champagne}, transparent)` }}
                />
                {children}
            </TransitionLink>
        </li>
    );
}

/* ═══════════════════════════════════════════════════════════════
   Premium Footer
   ═══════════════════════════════════════════════════════════════ */
const Footer = memo(({ year }: FooterProps) => {
    const { t } = useTranslation();
    const currentYear = year ?? new Date().getFullYear();
    const footerRef = useRef<HTMLElement>(null);
    const isInView = useInView(footerRef, { once: true, amount: 0.1 });
    const prefersReducedMotion = useReducedMotion();

    const navigationLinks = [
        { to: '/nasze-centrum', labelKey: 'nav.about' },
        { to: '/zabiegi', labelKey: 'nav.procedures' },
        { to: '/dla-pacjentow', labelKey: 'nav.patients' },
        { to: '/cennik', labelKey: 'nav.pricing' },
        { to: '/kontakt', labelKey: 'nav.contact' },
    ];

    const popularProcedures = ['augmentation', 'liposuction', 'rhinoplasty', 'facelift'];
    const crawlPriorityLinks = [
        {
            to: '/zabiegi',
            label: t(
                'footer.crawlPriority.procedures',
                'Plastic surgery procedures and treatment pathways'
            ),
        },
        {
            to: '/aktualnosci',
            label: t(
                'footer.crawlPriority.news',
                'Plastic surgery insights and post-treatment guidance'
            ),
        },
        {
            to: '/dla-pacjentow',
            label: t(
                'footer.crawlPriority.patients',
                'Patient preparation checklists and aftercare resources'
            ),
        },
        {
            to: '/zespol',
            label: t(
                'footer.crawlPriority.team',
                'Board-certified surgeon profiles and medical expertise'
            ),
        },
    ];

    const anim = prefersReducedMotion
        ? {}
        : {
              variants: FADE_UP,
              initial: 'hidden' as const,
              animate: isInView ? ('visible' as const) : ('hidden' as const),
              transition: { duration: 0.65, ease: EASE },
          };

    const stagger = prefersReducedMotion
        ? {}
        : {
              variants: STAGGER,
              initial: 'hidden' as const,
              animate: isInView ? ('visible' as const) : ('hidden' as const),
          };

    return (
        <footer
            ref={footerRef}
            className="relative w-full mt-auto z-10 overflow-hidden"
            role="contentinfo"
        >
            {/* ── Content — Frosted Sanctum glass panel ────────────────── */}
            <div
                className="relative w-full px-0 pt-0 pb-8 lg:pb-10"
                style={{
                    /* Transparent surface so page-level premium background remains visible */
                    background: 'transparent',
                    backdropFilter: 'none',
                    WebkitBackdropFilter: 'none',
                    /* Keep subtle edge definition */
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.72), inset 0 -1px 0 ${T.borderGlass}`,
                }}
            >
                {/* ── Ambient glow orbs (decorative) ──────────────────── */}
                <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none overflow-hidden"
                >
                    {/* Champagne top-right radial */}
                    <div
                        className="absolute -top-40 -right-20 w-[520px] h-[320px] rounded-full opacity-[0.18] dark:opacity-[0.10] blur-[90px]"
                        style={{
                            background:
                                'radial-gradient(ellipse at top right, #cea277 0%, transparent 70%)',
                        }}
                    />
                    {/* Plum deep bottom-left radial */}
                    <div
                        className="absolute -bottom-32 -left-16 w-[480px] h-[280px] rounded-full opacity-[0.12] dark:opacity-[0.08] blur-[80px]"
                        style={{
                            background:
                                'radial-gradient(ellipse at bottom left, #775262 0%, transparent 70%)',
                        }}
                    />
                    {/* Centre shimmer band */}
                    <div
                        className="absolute inset-x-0 top-[7rem] h-px opacity-60 dark:opacity-40"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.22) 25%, rgba(206,162,119,0.38) 50%, rgba(206,162,119,0.22) 75%, transparent 100%)',
                        }}
                    />
                </div>

                {/* ── Champagne fade bridge: separator → content ───────── */}
                <div
                    aria-hidden="true"
                    className="relative z-10 mx-6 sm:mx-8 md:mx-12 lg:mx-16 xl:mx-20 2xl:mx-28 h-px mb-8 lg:mb-10"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.28) 20%, rgba(206,162,119,0.50) 50%, rgba(206,162,119,0.28) 80%, transparent 100%)',
                        boxShadow: '0 1px 0 rgba(255,255,255,0.36)',
                    }}
                />

                {/* ── Content (padded) ─────────────────────────────────── */}
                <div className="relative z-10 px-6 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-28">
                    {/* ── Five-column grid ────────────────────────── */}
                    <motion.div
                        className="relative z-10 max-w-[1600px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-8 lg:gap-10 mb-12 lg:mb-14"
                        {...stagger}
                    >
                        {/* Brand */}
                        <motion.div {...anim}>
                            <TransitionLink to="/" className="inline-flex items-center mb-5">
                                <SharedElement layoutId="brand-mark-footer">
                                    <Image
                                        src="/Kwiatek.png"
                                        alt="Art Medical Center"
                                        width={100}
                                        height={30}
                                        className="h-7 w-auto"
                                        loading="lazy"
                                    />
                                </SharedElement>
                            </TransitionLink>
                            <p className="text-slate-500 dark:text-slate-400 text-[13px] leading-relaxed tracking-wide">
                                {t('footer.description')}
                            </p>
                        </motion.div>

                        {/* Navigation */}
                        <motion.div {...anim}>
                            <FooterHeading>{t('footer.navigationTitle')}</FooterHeading>
                            <ul className="space-y-2.5">
                                {navigationLinks.map((item) => (
                                    <FooterLink key={item.to} to={item.to}>
                                        {t(item.labelKey)}
                                    </FooterLink>
                                ))}
                            </ul>
                        </motion.div>

                        {/* Procedures */}
                        <motion.div {...anim}>
                            <FooterHeading>{t('footer.proceduresTitle')}</FooterHeading>
                            <ul className="space-y-2.5">
                                {popularProcedures.map((key) => (
                                    <FooterLink key={key} to="/zabiegi">
                                        {t(`home.recommended.procedures.${key}.title`)}
                                    </FooterLink>
                                ))}
                            </ul>
                        </motion.div>

                        {/* Crawl Priority Links */}
                        <motion.div {...anim}>
                            <FooterHeading>
                                {t('footer.crawlPriorityTitle', 'Priority Indexing Links')}
                            </FooterHeading>
                            <ul className="space-y-2.5">
                                {crawlPriorityLinks.map((item) => (
                                    <FooterLink key={item.to} to={item.to}>
                                        {item.label}
                                    </FooterLink>
                                ))}
                            </ul>
                        </motion.div>

                        {/* Contact */}
                        <motion.div {...anim}>
                            <FooterHeading>{t('footer.contactTitle')}</FooterHeading>
                            <ul className="space-y-3.5">
                                <li className="flex items-start gap-3">
                                    <MapPin
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] mt-0.5 shrink-0"
                                    />
                                    <span className="text-slate-500 dark:text-slate-400 text-[13px] leading-relaxed whitespace-pre-line">
                                        {t('footer.address')}
                                    </span>
                                </li>
                                <li className="flex items-center gap-3">
                                    <Phone
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                    />
                                    <a
                                        href={`tel:${t('footer.phone').replace(/\s/g, '')}`}
                                        className="text-slate-500 dark:text-slate-400 text-[13px] hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white transition-colors duration-300"
                                    >
                                        {t('footer.phone')}
                                    </a>
                                </li>
                                <li className="flex items-center gap-3">
                                    <Smartphone
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                    />
                                    <a
                                        href={`tel:${t('footer.phone2').replace(/\s/g, '')}`}
                                        className="text-slate-500 dark:text-slate-400 text-[13px] hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white transition-colors duration-300"
                                    >
                                        {t('footer.phone2')}
                                    </a>
                                </li>
                                <li className="flex items-center gap-3">
                                    <Mail
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                    />
                                    <a
                                        href={`mailto:${t('footer.email')}`}
                                        className="text-slate-500 dark:text-slate-400 text-[13px] hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white transition-colors duration-300"
                                    >
                                        {t('footer.email')}
                                    </a>
                                </li>
                            </ul>
                        </motion.div>

                        {/* Hours & Social */}
                        <motion.div {...anim}>
                            <FooterHeading>{t('footer.hoursTitle')}</FooterHeading>
                            <ul className="space-y-2.5 mb-6">
                                <li className="flex items-center gap-3">
                                    <Clock
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                    />
                                    <span className="text-slate-500 dark:text-slate-400 text-[13px]">
                                        {t('footer.hoursWeekdays')}
                                    </span>
                                </li>
                                <li className="flex items-center gap-3">
                                    <Clock
                                        size={15}
                                        className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                    />
                                    <span className="text-slate-500 dark:text-slate-400 text-[13px]">
                                        {t('footer.hoursSaturday')}
                                    </span>
                                </li>
                            </ul>

                            <div className="flex items-center gap-2.5">
                                <SocialIcon
                                    href="https://www.facebook.com/AmcArtMedicalCenter"
                                    label="Facebook"
                                >
                                    <Facebook size={15} />
                                </SocialIcon>
                                <SocialIcon
                                    href="https://www.instagram.com/amcartmedicalcenter"
                                    label="Instagram"
                                >
                                    <Instagram size={15} />
                                </SocialIcon>
                            </div>
                        </motion.div>
                    </motion.div>

                    {/* ── Bottom bar ──────────────────────────────── */}
                    <div className="relative z-10 max-w-[1600px] mx-auto">
                        {/* Premium frosted divider */}
                        <div
                            aria-hidden="true"
                            className="h-px mb-6"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.30) 25%, rgba(206,162,119,0.50) 50%, rgba(206,162,119,0.30) 75%, transparent 100%)',
                                boxShadow: '0 1px 0 rgba(255,255,255,0.40)',
                            }}
                        />
                        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                            <p className="text-slate-400 dark:text-slate-500 text-xs tracking-wide">
                                {t('footer.copyright', { year: currentYear })}
                            </p>
                            <nav
                                aria-label={t('footer.legalLinksLabel')}
                                className="flex flex-wrap items-center gap-5"
                            >
                                <TransitionLink
                                    to="/polityka-prywatnosci"
                                    className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300 focus-visible:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)]/50"
                                >
                                    {t('footer.privacyPolicy')}
                                </TransitionLink>
                                <span
                                    aria-hidden="true"
                                    className="w-px h-3"
                                    style={{
                                        background:
                                            'linear-gradient(to bottom, transparent, rgba(206,162,119,0.35), transparent)',
                                    }}
                                />
                                <TransitionLink
                                    to="/polityka-cookies"
                                    className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300 focus-visible:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)]/50"
                                >
                                    {t('footer.cookiePolicy')}
                                </TransitionLink>
                                <span
                                    aria-hidden="true"
                                    className="w-px h-3"
                                    style={{
                                        background:
                                            'linear-gradient(to bottom, transparent, rgba(206,162,119,0.35), transparent)',
                                    }}
                                />
                                <TransitionLink
                                    to="/regulamin"
                                    className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300 focus-visible:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--beige-richest-hex,#cea277)]/50"
                                >
                                    {t('footer.terms')}
                                </TransitionLink>
                            </nav>
                        </div>
                    </div>
                </div>
                {/* ── /Content (padded) ── */}
            </div>
        </footer>
    );
});

Footer.displayName = 'Footer';

export default Footer;
