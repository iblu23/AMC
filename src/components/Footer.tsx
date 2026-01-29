import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { memo } from 'react';
import logo from '../../icons/logo.png';

const Footer = memo(() => {
    const { t } = useTranslation();

    const navigationLinks = [
        { to: '/nasze-centrum', labelKey: 'nav.about' },
        { to: '/zabiegi', labelKey: 'nav.procedures' },
        { to: '/dla-pacjentow', labelKey: 'nav.patients' },
        { to: '/cennik', labelKey: 'nav.pricing' },
        { to: '/kontakt', labelKey: 'nav.contact' },
    ];

    const popularProcedures = ['augmentation', 'liposuction', 'rhinoplasty', 'facelift'];

    return (
        <footer className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pt-6 pb-4 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* Brand */}
                    <div className="space-y-6">
                        <Link to="/" className="flex items-center">
                            <img src={logo} alt="Art Medical Center" className="h-12 w-auto" />
                        </Link>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {t('footer.description')}
                        </p>
                        <div className="social-main">
                            <div className="social-main_back"></div>
                            <span className="social-text">SOCIAL</span>
                            <a
                                href="https://www.instagram.com/amcartmedicalcenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="Instagram"
                            >
                                <Instagram className="instagram-icon" size={20} />
                            </a>
                            <a
                                href="https://twitter.com/amcmedical"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="Twitter"
                            >
                                <svg
                                    className="twitter-icon"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                                </svg>
                            </a>
                            <a
                                href="https://www.facebook.com/AmcArtMedicalCenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="Facebook"
                            >
                                <Facebook className="facebook-icon" size={20} />
                            </a>
                            <a
                                href="https://youtube.com/@amcmedical"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="YouTube"
                            >
                                <svg
                                    className="youtube-icon"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                </svg>
                            </a>
                            <a
                                href="https://linkedin.com/company/amc-medical"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="LinkedIn"
                            >
                                <svg
                                    className="linkedin-icon"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                </svg>
                            </a>
                            <a
                                href="https://tiktok.com/@amcmedical"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="TikTok"
                            >
                                <svg
                                    className="tiktok-icon"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                                </svg>
                            </a>
                            <a
                                href="mailto:kontakt@artmedicalcenter.pl"
                                className="social-card"
                                aria-label="Email"
                            >
                                <Mail className="email-icon" size={20} />
                            </a>
                            <a href="tel:+48914617777" className="social-card" aria-label="Phone">
                                <Phone className="phone-icon" size={20} />
                            </a>
                            <a
                                href="https://maps.google.com/?q=Art+Medical+Center+Szczecin"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="social-card"
                                aria-label="Location"
                            >
                                <MapPin className="map-icon" size={20} />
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
                                    <Link
                                        to={item.to}
                                        className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium"
                                    >
                                        {t(item.labelKey)}
                                    </Link>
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
                                    <Link
                                        to="/zabiegi"
                                        className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium"
                                    >
                                        {t(`home.recommended.procedures.${key}.title`)}
                                    </Link>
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
                        {t('footer.copyright', { year: new Date().getFullYear() })}
                    </p>
                    <div className="flex gap-8">
                        <a
                            href="#"
                            className="text-slate-500 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.privacyPolicy')}
                        </a>
                        <a
                            href="#"
                            className="text-slate-500 hover:text-primary text-xs font-medium uppercase tracking-widest transition-colors"
                        >
                            {t('footer.terms')}
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
});

Footer.displayName = 'Footer';

export default Footer;
