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
} from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { memo, useState, type FormEvent } from 'react';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';
import HeartbeatSeparator from './HeartbeatSeparator';

interface FooterProps {
    year?: number;
}

const Footer = memo(({ year }: FooterProps) => {
    const { t } = useTranslation();
    const currentYear = year ?? new Date().getFullYear();
    const [email, setEmail] = useState('');

    const navigationLinks = [
        { to: '/nasze-centrum', labelKey: 'nav.about' },
        { to: '/zabiegi', labelKey: 'nav.procedures' },
        { to: '/dla-pacjentow', labelKey: 'nav.patients' },
        { to: '/cennik', labelKey: 'nav.pricing' },
        { to: '/kontakt', labelKey: 'nav.contact' },
    ];

    const popularProcedures = ['augmentation', 'liposuction', 'rhinoplasty', 'facelift'];

    const handleNewsletterSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!email) return;
        setEmail('');
    };

    return (
        <footer className="bg-transparent border-none pt-6 pb-4 mt-auto relative z-10" role="contentinfo">
            <HeartbeatSeparator />

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-10">
                {/* Top row: Logo + Description + Newsletter — all in one line on desktop */}
                <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6 lg:gap-10 mb-10 pb-8 border-b border-slate-200/40 dark:border-slate-700/30">
                    {/* Logo */}
                    <TransitionLink to="/" className="flex-shrink-0">
                        <SharedElement layoutId="brand-mark-footer">
                            <Image
                                src="/Kwiatek.png"
                                alt="Art Medical Center"
                                width={100}
                                height={30}
                                className="h-8 w-auto"
                                loading="lazy"
                            />
                        </SharedElement>
                    </TransitionLink>

                    {/* Description */}
                    <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-sm flex-shrink-0">
                        {t('footer.description')}
                    </p>

                    {/* Newsletter */}
                    <div className="flex-1 w-full lg:w-auto lg:max-w-md lg:ml-auto">
                        <h3 className="text-slate-900 dark:text-white font-medium text-sm mb-1">
                            {t('footer.newsletterTitle')}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mb-3">
                            {t('footer.newsletterDescription')}
                        </p>
                        <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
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
                                className="flex-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40 text-slate-700 dark:text-slate-300 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                            />
                            <button
                                type="submit"
                                className="px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0"
                            >
                                {t('footer.newsletterButton')}
                                <ArrowRight size={14} />
                            </button>
                        </form>
                    </div>
                </div>

                {/* Main columns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 mb-10">
                    {/* Navigation */}
                    <div>
                        <h3 className="text-slate-800 dark:text-slate-200 font-medium uppercase tracking-widest text-xs mb-6">
                            {t('footer.navigationTitle')}
                        </h3>
                        <ul className="space-y-3">
                            {navigationLinks.map((item) => (
                                <li key={item.to}>
                                    <TransitionLink
                                        to={item.to}
                                        className="text-slate-500 dark:text-slate-400 hover:text-primary transition-colors text-sm"
                                    >
                                        {t(item.labelKey)}
                                    </TransitionLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Procedures */}
                    <div>
                        <h3 className="text-slate-800 dark:text-slate-200 font-medium uppercase tracking-widest text-xs mb-6">
                            {t('footer.proceduresTitle')}
                        </h3>
                        <ul className="space-y-3">
                            {popularProcedures.map((key) => (
                                <li key={key}>
                                    <TransitionLink
                                        to="/zabiegi"
                                        className="text-slate-500 dark:text-slate-400 hover:text-primary transition-colors text-sm"
                                    >
                                        {t(`home.recommended.procedures.${key}.title`)}
                                    </TransitionLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-slate-800 dark:text-slate-200 font-medium uppercase tracking-widest text-xs mb-6">
                            {t('footer.contactTitle')}
                        </h3>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <MapPin size={16} className="text-primary mt-0.5 shrink-0" />
                                <span className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed whitespace-pre-line">
                                    {t('footer.address')}
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Phone size={16} className="text-primary shrink-0" />
                                <a
                                    href={`tel:${t('footer.phone').replace(/\s/g, '')}`}
                                    className="text-slate-500 dark:text-slate-400 text-sm hover:text-primary transition-colors"
                                >
                                    {t('footer.phone')}
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <Smartphone size={16} className="text-primary shrink-0" />
                                <a
                                    href={`tel:${t('footer.phone2').replace(/\s/g, '')}`}
                                    className="text-slate-500 dark:text-slate-400 text-sm hover:text-primary transition-colors"
                                >
                                    {t('footer.phone2')}
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <Mail size={16} className="text-primary shrink-0" />
                                <a
                                    href={`mailto:${t('footer.email')}`}
                                    className="text-slate-500 dark:text-slate-400 text-sm hover:text-primary transition-colors"
                                >
                                    {t('footer.email')}
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Hours & Social */}
                    <div>
                        <h3 className="text-slate-800 dark:text-slate-200 font-medium uppercase tracking-widest text-xs mb-6">
                            {t('footer.hoursTitle')}
                        </h3>
                        <ul className="space-y-3 mb-6">
                            <li className="flex items-center gap-3">
                                <Clock size={16} className="text-primary shrink-0" />
                                <span className="text-slate-500 dark:text-slate-400 text-sm">
                                    {t('footer.hoursWeekdays')}
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Clock size={16} className="text-primary shrink-0" />
                                <span className="text-slate-500 dark:text-slate-400 text-sm">
                                    {t('footer.hoursSaturday')}
                                </span>
                            </li>
                        </ul>

                        <div className="flex items-center gap-3">
                            <a
                                href="https://www.facebook.com/AmcArtMedicalCenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Facebook"
                                className="w-10 h-10 rounded-xl bg-white/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/30 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-primary hover:scale-105 transition-all"
                            >
                                <Facebook size={16} />
                            </a>
                            <a
                                href="https://www.instagram.com/amcartmedicalcenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Instagram"
                                className="w-10 h-10 rounded-xl bg-white/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/30 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-primary hover:scale-105 transition-all"
                            >
                                <Instagram size={16} />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="pt-6 border-t border-slate-200/40 dark:border-slate-700/30 flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-slate-400 dark:text-slate-500 text-xs">
                        {t('footer.copyright', { year: currentYear })}
                    </p>
                    <nav aria-label={t('footer.legalLinksLabel')} className="flex flex-wrap items-center gap-6">
                        <TransitionLink
                            to="/polityka-prywatnosci"
                            className="text-slate-400 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.privacyPolicy')}
                        </TransitionLink>
                        <TransitionLink
                            to="/polityka-cookies"
                            className="text-slate-400 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.cookiePolicy')}
                        </TransitionLink>
                        <TransitionLink
                            to="/regulamin"
                            className="text-slate-400 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.terms')}
                        </TransitionLink>
                    </nav>
                </div>
            </div>
        </footer>
    );
});

Footer.displayName = 'Footer';

export default Footer;
