'use client';

import {
    Facebook,
    Instagram,
    Mail,
    MapPin,
    Phone,
    Smartphone,
    Clock,
    ArrowRight,
    Heart,
} from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { memo, useRef, useCallback, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';
import HeartbeatSeparator from './HeartbeatSeparator';

interface FooterProps {
    year?: number;
}

/* ── Animation presets ────────────────────────────────────────────── */
const FADE_UP = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0 },
};

const STAGGER_CONTAINER = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
};

const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

/* ── Social icon wrapper ──────────────────────────────────────────── */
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
            className="group/social relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 border border-white/10 hover:border-[var(--beige-richest-hex,#cea277)]/40 bg-white/5 hover:bg-white/10 backdrop-blur-sm"
        >
            <span className="text-slate-400 group-hover/social:text-[var(--beige-richest-hex,#cea277)] transition-colors duration-300">
                {children}
            </span>
            {/* Hover glow ring */}
            <span className="absolute inset-0 rounded-full opacity-0 group-hover/social:opacity-100 transition-opacity duration-500 pointer-events-none ring-1 ring-[var(--beige-richest-hex,#cea277)]/20" />
        </a>
    );
}

/* ── Column heading ───────────────────────────────────────────────── */
function FooterHeading({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--beige-richest-hex,#cea277)] mb-6 lg:mb-8 relative inline-block">
            {children}
            <span className="absolute -bottom-2 left-0 w-8 h-px bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)]/60 to-transparent" />
        </h3>
    );
}

/* ── Footer link with premium hover ───────────────────────────────── */
function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
    return (
        <li>
            <TransitionLink
                to={to}
                className="group/link relative inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors duration-300 py-1"
            >
                <span className="absolute left-0 bottom-0 w-0 h-px bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-transparent group-hover/link:w-full transition-all duration-500" />
                {children}
            </TransitionLink>
        </li>
    );
}

/* ════════════════════════════════════════════════════════════════════
   Premium Footer Component
   ════════════════════════════════════════════════════════════════════ */
const Footer = memo(({ year }: FooterProps) => {
    const { t } = useTranslation();
    const currentYear = year ?? new Date().getFullYear();
    const footerRef = useRef<HTMLElement>(null);
    const isInView = useInView(footerRef, { once: true, amount: 0.1 });
    const prefersReducedMotion = useReducedMotion();

    const [email, setEmail] = useState('');
    const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'success'>('idle');

    const handleSubscribe = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            if (!email.trim()) return;
            // Placeholder — wire to real API when ready
            setSubscribeStatus('success');
            setEmail('');
            globalThis.setTimeout(() => setSubscribeStatus('idle'), 4000);
        },
        [email]
    );

    const navigationLinks = [
        { to: '/nasze-centrum', labelKey: 'nav.about' },
        { to: '/zabiegi', labelKey: 'nav.procedures' },
        { to: '/dla-pacjentow', labelKey: 'nav.patients' },
        { to: '/cennik', labelKey: 'nav.pricing' },
        { to: '/kontakt', labelKey: 'nav.contact' },
    ];

    const popularProcedures = ['augmentation', 'liposuction', 'rhinoplasty', 'facelift'];

    const animateProps = prefersReducedMotion
        ? {}
        : {
              variants: FADE_UP,
              initial: 'hidden' as const,
              animate: isInView ? ('visible' as const) : ('hidden' as const),
              transition: { duration: 0.7, ease: EASE_PREMIUM },
          };

    const containerProps = prefersReducedMotion
        ? {}
        : {
              variants: STAGGER_CONTAINER,
              initial: 'hidden' as const,
              animate: isInView ? ('visible' as const) : ('hidden' as const),
          };

    return (
        <footer
            ref={footerRef}
            className="relative w-full mt-auto z-10 overflow-hidden"
            role="contentinfo"
        >
            {/* ── Decorative HeartbeatSeparator at top ──────────────── */}
            <HeartbeatSeparator />

            {/* ── Ambient background gradients ─────────────────────── */}
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                {/* Dark base */}
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(45,32,44,0.97) 0%, rgba(30,20,29,0.99) 60%, rgba(20,12,19,1) 100%)',
                    }}
                />
                {/* Soft radial glow — top-left gold */}
                <div
                    className="absolute top-0 left-0 w-[600px] h-[400px] opacity-[0.06]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 20% 10%, var(--beige-richest-hex, #cea277) 0%, transparent 70%)',
                    }}
                />
                {/* Soft radial glow — bottom-right plum */}
                <div
                    className="absolute bottom-0 right-0 w-[500px] h-[350px] opacity-[0.04]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 80% 90%, var(--beige-iris-hex, #ede8f5) 0%, transparent 70%)',
                    }}
                />
                {/* Noise texture overlay */}
                <div
                    className="absolute inset-0 opacity-[0.025]"
                    style={{
                        backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                    }}
                />
            </div>

            {/* ── Main footer content ──────────────────────────────── */}
            <div className="relative z-10 w-full px-6 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-28 pt-16 pb-8 lg:pt-20 lg:pb-10">
                {/* ── Top: Brand + Newsletter row ──────────────────── */}
                <div className="max-w-[1600px] mx-auto mb-14 lg:mb-16">
                    <motion.div
                        className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10"
                        {...containerProps}
                    >
                        {/* Brand column */}
                        <motion.div className="space-y-5 max-w-md" {...animateProps}>
                            <TransitionLink to="/" className="inline-flex items-center">
                                <SharedElement layoutId="brand-mark-footer">
                                    <Image
                                        src="/Kwiatek.png"
                                        alt="Art Medical Center"
                                        width={180}
                                        height={54}
                                        className="h-14 w-auto"
                                        loading="lazy"
                                    />
                                </SharedElement>
                            </TransitionLink>
                            <p className="text-slate-400 text-sm leading-relaxed tracking-wide">
                                {t('footer.description')}
                            </p>
                        </motion.div>

                        {/* Newsletter */}
                        <motion.div className="max-w-sm w-full lg:w-auto" {...animateProps}>
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--beige-richest-hex,#cea277)] mb-3">
                                {t('footer.newsletterTitle')}
                            </p>
                            <p className="text-slate-500 text-xs mb-4 leading-relaxed">
                                {t('footer.newsletterDescription')}
                            </p>
                            <form
                                onSubmit={handleSubscribe}
                                className="flex items-stretch gap-0 rounded-full overflow-hidden border border-white/10 focus-within:border-[var(--beige-richest-hex,#cea277)]/40 transition-colors duration-300 bg-white/[0.03]"
                            >
                                <label htmlFor="footer-email" className="sr-only">
                                    {t('footer.newsletterPlaceholder')}
                                </label>
                                <input
                                    id="footer-email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={t('footer.newsletterPlaceholder')}
                                    className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 px-5 py-3 outline-none min-w-0"
                                />
                                <button
                                    type="submit"
                                    aria-label={t('footer.newsletterButton')}
                                    className="px-5 flex items-center justify-center text-[var(--beige-richest-hex,#cea277)] hover:text-white hover:bg-[var(--beige-richest-hex,#cea277)]/20 transition-all duration-300"
                                >
                                    <ArrowRight size={18} />
                                </button>
                            </form>
                            {subscribeStatus === 'success' && (
                                <p className="text-emerald-400 text-xs mt-2 flex items-center gap-1.5">
                                    <Heart size={12} className="fill-emerald-400" />
                                    {t('footer.newsletterSuccess')}
                                </p>
                            )}
                        </motion.div>
                    </motion.div>
                </div>

                {/* ── Decorative divider ───────────────────────────── */}
                <div
                    className="max-w-[1600px] mx-auto h-px mb-14 lg:mb-16"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.2) 20%, rgba(206,162,119,0.15) 50%, rgba(206,162,119,0.2) 80%, transparent 100%)',
                    }}
                />

                {/* ── Four-column grid ─────────────────────────────── */}
                <motion.div
                    className="max-w-[1600px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-14 mb-14 lg:mb-16"
                    {...containerProps}
                >
                    {/* Column 1 — Navigation */}
                    <motion.div {...animateProps}>
                        <FooterHeading>{t('footer.navigationTitle')}</FooterHeading>
                        <ul className="space-y-3">
                            {navigationLinks.map((item) => (
                                <FooterLink key={item.to} to={item.to}>
                                    {t(item.labelKey)}
                                </FooterLink>
                            ))}
                        </ul>
                    </motion.div>

                    {/* Column 2 — Popular Procedures */}
                    <motion.div {...animateProps}>
                        <FooterHeading>{t('footer.proceduresTitle')}</FooterHeading>
                        <ul className="space-y-3">
                            {popularProcedures.map((key) => (
                                <FooterLink key={key} to="/zabiegi">
                                    {t(`home.recommended.procedures.${key}.title`)}
                                </FooterLink>
                            ))}
                        </ul>
                    </motion.div>

                    {/* Column 3 — Contact */}
                    <motion.div {...animateProps}>
                        <FooterHeading>{t('footer.contactTitle')}</FooterHeading>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <MapPin
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] mt-0.5 shrink-0"
                                />
                                <span className="text-slate-400 text-sm leading-relaxed whitespace-pre-line">
                                    {t('footer.address')}
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Phone
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                />
                                <a
                                    href={`tel:${t('footer.phone').replace(/\s/g, '')}`}
                                    className="text-slate-400 text-sm hover:text-white transition-colors duration-300"
                                >
                                    {t('footer.phone')}
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <Smartphone
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                />
                                <a
                                    href={`tel:${t('footer.phone2').replace(/\s/g, '')}`}
                                    className="text-slate-400 text-sm hover:text-white transition-colors duration-300"
                                >
                                    {t('footer.phone2')}
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <Mail
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                />
                                <a
                                    href={`mailto:${t('footer.email')}`}
                                    className="text-slate-400 text-sm hover:text-white transition-colors duration-300"
                                >
                                    {t('footer.email')}
                                </a>
                            </li>
                        </ul>
                    </motion.div>

                    {/* Column 4 — Hours & Social */}
                    <motion.div {...animateProps}>
                        <FooterHeading>{t('footer.hoursTitle')}</FooterHeading>
                        <ul className="space-y-3 mb-8">
                            <li className="flex items-center gap-3">
                                <Clock
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                />
                                <span className="text-slate-400 text-sm">
                                    {t('footer.hoursWeekdays')}
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Clock
                                    size={16}
                                    className="text-[var(--beige-richest-hex,#cea277)] shrink-0"
                                />
                                <span className="text-slate-400 text-sm">
                                    {t('footer.hoursSaturday')}
                                </span>
                            </li>
                        </ul>

                        {/* Social icons */}
                        <div className="flex items-center gap-3">
                            <SocialIcon
                                href="https://www.facebook.com/AmcArtMedicalCenter"
                                label="Facebook"
                            >
                                <Facebook size={16} />
                            </SocialIcon>
                            <SocialIcon
                                href="https://www.instagram.com/amcartmedicalcenter"
                                label="Instagram"
                            >
                                <Instagram size={16} />
                            </SocialIcon>
                        </div>
                    </motion.div>
                </motion.div>

                {/* ── Bottom bar ───────────────────────────────────── */}
                <div className="max-w-[1600px] mx-auto">
                    <div
                        className="h-px mb-6"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.15) 30%, rgba(206,162,119,0.1) 50%, rgba(206,162,119,0.15) 70%, transparent 100%)',
                        }}
                    />
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                        <p className="text-slate-500 text-xs tracking-wide">
                            {t('footer.copyright', { year: currentYear })}
                        </p>
                        <nav
                            aria-label={t('footer.legalLinksLabel')}
                            className="flex flex-wrap items-center gap-6"
                        >
                            <TransitionLink
                                to="/polityka-prywatnosci"
                                className="text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-300"
                            >
                                {t('footer.privacyPolicy')}
                            </TransitionLink>
                            <span className="w-px h-3 bg-white/10" aria-hidden="true" />
                            <TransitionLink
                                to="/polityka-cookies"
                                className="text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-300"
                            >
                                {t('footer.cookiePolicy')}
                            </TransitionLink>
                            <span className="w-px h-3 bg-white/10" aria-hidden="true" />
                            <TransitionLink
                                to="/regulamin"
                                className="text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-300"
                            >
                                {t('footer.terms')}
                            </TransitionLink>
                        </nav>
                    </div>
                </div>
            </div>
        </footer>
    );
});

Footer.displayName = 'Footer';

export default Footer;
