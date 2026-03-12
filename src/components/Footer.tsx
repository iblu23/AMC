'use client';

import { Facebook, Instagram, Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { memo } from 'react';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';

interface FooterProps {
    year?: number;
}

const Footer = memo(({ year }: FooterProps) => {
    const { t, i18n } = useTranslation();
    const currentYear = year ?? new Date().getFullYear();
    const locale = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const proceduresPath = `/${locale}/procedures`;

    const navigationLinks = [
        { to: '/nasze-centrum', labelKey: 'nav.about' },
        { to: proceduresPath, labelKey: 'nav.procedures' },
        { to: '/dla-pacjentow', labelKey: 'nav.patients' },
        { to: '/cennik', labelKey: 'nav.pricing' },
        { to: '/kontakt', labelKey: 'nav.contact' },
    ];

    const popularProcedures = ['augmentation', 'liposuction', 'rhinoplasty', 'facelift'];

    return (
        <footer className="bg-transparent border-none pt-6 pb-4 mt-auto relative z-10 theme-footer">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* Brand */}
                    <div className="space-y-6">
                        <TransitionLink to="/" className="flex items-center">
                            <SharedElement layoutId="brand-mark-footer">
                                <Image
                                    src="/Kwiatek.png"
                                    alt="Art Medical Center"
                                    width={160}
                                    height={48}
                                    className="h-12 w-auto"
                                    loading="lazy"
                                />
                            </SharedElement>
                        </TransitionLink>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {t('footer.description')}
                        </p>
                        <div className="flex gap-4">
                            <a
                                href="https://www.facebook.com/AmcArtMedicalCenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Facebook"
                                className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:scale-110 transition-all shadow-sm"
                            >
                                <Facebook size={20} />
                            </a>
                            <a
                                href="https://www.instagram.com/amcartmedicalcenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Instagram"
                                className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:scale-110 transition-all shadow-sm"
                            >
                                <Instagram size={20} />
                            </a>
                        </div>
                    </div>

                    {/* Links */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            {t('footer.navigationTitle')}
                        </h3>
                        <ul className="space-y-4">
                            {navigationLinks.map((item) => (
                                <li key={item.to}>
                                    <TransitionLink
                                        to={item.to}
                                        className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium"
                                    >
                                        {t(item.labelKey)}
                                    </TransitionLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Procedures */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            {t('footer.proceduresTitle')}
                        </h3>
                        <ul className="space-y-4">
                            {popularProcedures.map((key) => (
                                <li key={key}>
                                    <TransitionLink
                                        to={proceduresPath}
                                        className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium"
                                    >
                                        {t(`home.recommended.procedures.${key}.title`)}
                                    </TransitionLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            {t('footer.contactTitle')}
                        </h3>
                        <ul className="space-y-6">
                            <li className="flex items-start gap-4">
                                <div className="text-primary mt-1">
                                    <MapPin size={20} />
                                </div>
                                <span className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                                    {t('footer.address')}
                                </span>
                            </li>
                            <li className="flex items-center gap-4">
                                <div className="text-primary">
                                    <Phone size={20} />
                                </div>
                                <span className="text-slate-600 dark:text-slate-400 font-medium">
                                    {t('footer.phone')}
                                </span>
                            </li>
                            <li className="flex items-center gap-4">
                                <div className="text-primary">
                                    <Smartphone size={20} />
                                </div>
                                <span className="text-slate-600 dark:text-slate-400 font-medium">
                                    {t('footer.phone2')}
                                </span>
                            </li>
                            <li className="flex items-center gap-4">
                                <div className="text-primary">
                                    <Mail size={20} />
                                </div>
                                <span className="text-slate-600 dark:text-slate-400 text-sm">
                                    {t('footer.email')}
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-slate-500 dark:text-slate-500 text-sm">
                        {t('footer.copyright', { year: currentYear })}
                    </p>
                    <div className="flex gap-8">
                        <TransitionLink
                            to="/polityka-prywatnosci"
                            className="text-slate-500 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.privacyPolicy')}
                        </TransitionLink>
                        <TransitionLink
                            to="/polityka-cookies"
                            className="text-slate-500 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.cookiePolicy')}
                        </TransitionLink>
                    </div>
                </div>
            </div>
        </footer>
    );
});

Footer.displayName = 'Footer';

export default Footer;
