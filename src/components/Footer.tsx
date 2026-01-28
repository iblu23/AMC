import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Footer = () => {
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
        <footer
            className="relative bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pt-24 pb-12 mt-auto overflow-hidden"
            style={{
                backgroundImage: 'url("/news/footer_img.png")',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed'
            }}
        >
            {/* Overlay for readability */}
            <div className="absolute inset-0 bg-white/90 dark:bg-slate-950/90 backdrop-blur-[2px]" />

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">

                    {/* Brand */}
                    <div className="space-y-6">
                        <Link to="/" className="text-2xl font-black text-primary tracking-tighter flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center text-sm">AMC</span>
                            <span className="dark:text-white">MEDICAL <span className="text-primary font-light">CENTER</span></span>
                        </Link>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {t('footer.description')}
                        </p>
                        <div className="flex gap-4">
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:scale-110 transition-all shadow-sm">
                                <Facebook size={20} />
                            </a>
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-primary dark:hover:text-primary hover:scale-110 transition-all shadow-sm">
                                <Instagram size={20} />
                            </a>
                        </div>
                    </div>

                    {/* Links */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-black uppercase tracking-widest text-sm mb-8">{t('footer.navigationTitle')}</h3>
                        <ul className="space-y-4">
                            {navigationLinks.map((item) => (
                                <li key={item.to}>
                                    <Link to={item.to} className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium">
                                        {t(item.labelKey)}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Procedures */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-black uppercase tracking-widest text-sm mb-8">{t('footer.proceduresTitle')}</h3>
                        <ul className="space-y-4">
                            {popularProcedures.map((key) => (
                                <li key={key}>
                                    <Link to="/zabiegi" className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium">
                                        {t(`home.recommended.procedures.${key}.title`)}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-black uppercase tracking-widest text-sm mb-8">{t('footer.contactTitle')}</h3>
                        <ul className="space-y-6">
                            <li className="flex items-start gap-4">
                                <div className="text-primary mt-1"><MapPin size={20} /></div>
                                <span className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: t('footer.address') }} />
                            </li>
                            <li className="flex items-center gap-4">
                                <div className="text-primary"><Phone size={20} /></div>
                                <span className="text-slate-600 dark:text-slate-400 font-bold">{t('footer.phone')}</span>
                            </li>
                            <li className="flex items-center gap-4">
                                <div className="text-primary"><Mail size={20} /></div>
                                <span className="text-slate-600 dark:text-slate-400 text-sm">{t('footer.email')}</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-10 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
                    <p className="text-slate-500 dark:text-slate-500 text-sm">
                        {t('footer.copyright', { year: new Date().getFullYear() })}
                    </p>
                    <div className="flex gap-8">
                        <a href="#" className="text-slate-500 hover:text-primary text-xs font-bold uppercase tracking-widest transition-colors">{t('footer.privacyPolicy')}</a>
                        <a href="#" className="text-slate-500 hover:text-primary text-xs font-bold uppercase tracking-widest transition-colors">{t('footer.terms')}</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
