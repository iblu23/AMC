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
            className="group/s relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300
                       border border-slate-200/60 dark:border-white/10 hover:border-[var(--beige-richest-hex,#cea277)]/40
                       bg-white/40 dark:bg-white/5 hover:bg-white/60 dark:hover:bg-white/10 backdrop-blur-sm"
        >
            <span className="text-slate-500 dark:text-slate-400 group-hover/s:text-[var(--beige-richest-hex,#cea277)] transition-colors duration-300">
                {children}
            </span>
        </a>
    );
}

function FooterHeading({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="relative inline-block text-xs font-semibold uppercase tracking-[0.25em] text-slate-800 dark:text-[var(--beige-richest-hex,#cea277)] mb-6 lg:mb-7">
            {children}
            <span className="absolute -bottom-1.5 left-0 w-8 h-px bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)]/40 to-transparent" />
        </h3>
    );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
    return (
        <li>
            <TransitionLink
                to={to}
                className="group/l relative inline-flex items-center text-[13px] text-slate-500 dark:text-slate-400 hover:text-[var(--beige-richest-hex,#cea277)] dark:hover:text-white transition-colors duration-300 py-0.5"
            >
                <span className="absolute left-0 bottom-0 w-0 h-px bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)] to-transparent group-hover/l:w-full transition-all duration-500" />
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

    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);

    const handleSubscribe = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            if (!email.trim()) return;
            setSubscribed(true);
            setEmail('');
            globalThis.setTimeout(() => setSubscribed(false), 4000);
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
            className="relative w-full mt-auto z-10 bg-transparent"
            role="contentinfo"
        >
            {/* ── HeartbeatSeparator as top decorative border ── */}
            <HeartbeatSeparator />

            {/* ── Content ────────────────────────────────────── */}
            <div className="relative w-full px-6 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-28 pt-12 pb-8 lg:pt-14 lg:pb-10">
                {/* ── Top: Logo + Description | Newsletter ───── */}
                <div className="max-w-[1600px] mx-auto mb-12 lg:mb-14">
                    <motion.div
                        className="flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-10"
                        {...stagger}
                    >
                        {/* Logo — compact */}
                        <motion.div className="flex-shrink-0" {...anim}>
                            <TransitionLink to="/" className="inline-flex items-center">
                                <SharedElement layoutId="brand-mark-footer">
                                    <Image
                                        src="/Kwiatek.png"
                                        alt="Art Medical Center"
                                        width={120}
                                        height={36}
                                        className="h-9 w-auto"
                                        loading="lazy"
                                    />
                                </SharedElement>
                            </TransitionLink>
                        </motion.div>

                        {/* Description */}
                        <motion.p
                            className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed tracking-wide max-w-sm flex-shrink-0"
                            {...anim}
                        >
                            {t('footer.description')}
                        </motion.p>

                        {/* Newsletter — pushed right */}
                        <motion.div
                            className="flex-1 w-full lg:w-auto lg:max-w-sm lg:ml-auto"
                            {...anim}
                        >
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-800 dark:text-[var(--beige-richest-hex,#cea277)] mb-1.5">
                                {t('footer.newsletterTitle')}
                            </p>
                            <p className="text-slate-500 dark:text-slate-500 text-xs mb-3 leading-relaxed">
                                {t('footer.newsletterDescription')}
                            </p>
                            <form
                                onSubmit={handleSubscribe}
                                className="flex items-stretch rounded-full overflow-hidden border border-slate-200/80 dark:border-white/10 focus-within:border-[var(--beige-richest-hex,#cea277)]/50 transition-colors duration-300 bg-white/50 dark:bg-white/[0.03] backdrop-blur-sm"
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
                                    className="flex-1 bg-transparent text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-5 py-2.5 outline-none min-w-0"
                                />
                                <button
                                    type="submit"
                                    aria-label={t('footer.newsletterButton')}
                                    className="px-5 flex items-center justify-center text-[var(--beige-richest-hex,#cea277)] hover:text-white hover:bg-[var(--beige-richest-hex,#cea277)]/80 rounded-r-full transition-all duration-300"
                                >
                                    <ArrowRight size={16} />
                                </button>
                            </form>
                            {subscribed && (
                                <p className="text-emerald-400 text-xs mt-2 flex items-center gap-1.5">
                                    <Heart size={12} className="fill-emerald-400" />
                                    {t('footer.newsletterSuccess')}
                                </p>
                            )}
                        </motion.div>
                    </motion.div>
                </div>

                {/* ── Subtle divider ────────────────────────────── */}
                <div
                    className="max-w-[1600px] mx-auto h-px mb-12 lg:mb-14"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.25) 20%, rgba(206,162,119,0.15) 50%, rgba(206,162,119,0.25) 80%, transparent 100%)',
                    }}
                />

                {/* ── Four-column grid ────────────────────────── */}
                <motion.div
                    className="max-w-[1600px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-12 lg:mb-14"
                    {...stagger}
                >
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
                <div className="max-w-[1600px] mx-auto">
                    <div
                        className="h-px mb-6"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(206,162,119,0.2) 30%, rgba(206,162,119,0.12) 50%, rgba(206,162,119,0.2) 70%, transparent 100%)',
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
                                className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300"
                            >
                                {t('footer.privacyPolicy')}
                            </TransitionLink>
                            <span
                                className="w-px h-3 bg-slate-300/60 dark:bg-white/10"
                                aria-hidden="true"
                            />
                            <TransitionLink
                                to="/polityka-cookies"
                                className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300"
                            >
                                {t('footer.cookiePolicy')}
                            </TransitionLink>
                            <span
                                className="w-px h-3 bg-slate-300/60 dark:bg-white/10"
                                aria-hidden="true"
                            />
                            <TransitionLink
                                to="/regulamin"
                                className="text-slate-400 dark:text-slate-500 hover:text-[var(--beige-richest-hex,#cea277)] text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300"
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
