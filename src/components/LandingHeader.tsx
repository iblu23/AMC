import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ThemeSwitcher from './ThemeSwitcher';
import logo from '../../icons/logo.png';

const LandingHeader = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const location = useLocation();
    const { t, i18n } = useTranslation();

    useEffect(() => {
        let ticking = false;
        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    setScrolled(window.scrollY > 20);
                    ticking = false;
                });
                ticking = true;
            }
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close menu when route changes
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location]);

    const availableLanguages = [
        { code: 'pl', label: t('language.pl') },
        { code: 'en', label: t('language.en') },
    ];

    const currentLanguage = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    const navItems = [
        { labelKey: 'nav.about', href: '/nasze-centrum' },
        { labelKey: 'nav.team', href: '/zespol' },
        { labelKey: 'nav.procedures', href: '/zabiegi' },
        { labelKey: 'nav.patients', href: '/dla-pacjentow' },
        { labelKey: 'nav.pricing', href: '/cennik' },
        { labelKey: 'nav.news', href: '/aktualnosci' },
        { labelKey: 'nav.gallery', href: '/galeria' },
        { labelKey: 'nav.contact', href: '/kontakt' },
    ];

    const handleLanguageChange = (language: string) => {
        i18n.changeLanguage(language);
        setIsMenuOpen(false);
    };

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-gradient-medical/80 backdrop-blur-sm ${scrolled ? 'py-4 shadow-lg shadow-primary/10' : 'py-6'
                }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className={`rounded-full transition-all duration-300 ${scrolled ? 'glass px-6 py-2' : 'bg-transparent py-2'
                    }`}>
                    <div className="flex justify-between items-center">
                        <div className="flex-shrink-0 pr-2 mr-2">
                            <Link to="/" className="flex items-center gap-3 group">
                                <img src={logo} alt="Art Medical Center" className="h-10 w-auto transition-transform group-hover:scale-105" />
                                <span className="text-gradient font-black text-xl tracking-tighter hidden xs:block">
                                    MEDICAL CENTER
                                </span>
                            </Link>
                        </div>

                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex items-center space-x-1">
                            {navItems.map((item) => (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    className={`px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 group/nav ${location.pathname === item.href
                                        ? 'bg-primary/10'
                                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <span className={`${location.pathname === item.href
                                        ? 'text-gradient'
                                        : 'text-slate-600 dark:text-slate-300 group-hover/nav:text-gradient'
                                        } transition-all duration-300`}>
                                        {t(item.labelKey)}
                                    </span>
                                </Link>
                            ))}
                        </nav>

                        <div className="flex items-center space-x-4">
                            <div className="hidden md:flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 p-1">
                                {availableLanguages.map((language) => (
                                    <button
                                        key={language.code}
                                        onClick={() => handleLanguageChange(language.code)}
                                        className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${currentLanguage === language.code
                                            ? 'bg-primary text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                            }`}
                                        aria-label={t('language.switcherLabel', { language: language.label })}
                                    >
                                        {language.code.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                            <ThemeSwitcher />

                            <button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="lg:hidden p-2 text-slate-700 dark:text-slate-200 hover:text-primary transition-colors"
                            >
                                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                            </button>

                            <Link to="/kontakt" className="hidden md:flex items-center justify-center whitespace-nowrap px-6 py-2.5 bg-primary text-white rounded-full font-bold text-sm hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20">
                                {t('buttons.bookAppointment')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation */}
            {isMenuOpen && (
                <div className="lg:hidden mx-4 mt-2 p-6 rounded-3xl glass animate-in fade-in slide-in-from-top-4 duration-300">
                    <nav className="flex flex-col space-y-4">
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                to={item.href}
                                className={`text-lg font-bold py-2 ${location.pathname === item.href ? 'text-primary' : 'text-slate-700 dark:text-slate-200'
                                    }`}
                            >
                                {t(item.labelKey)}
                            </Link>
                        ))}
                        <div className="flex items-center justify-between gap-2">
                            {availableLanguages.map((language) => (
                                <button
                                    key={language.code}
                                    onClick={() => handleLanguageChange(language.code)}
                                    className={`flex-1 py-3 rounded-xl font-semibold ${currentLanguage === language.code
                                        ? 'bg-primary text-white'
                                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                        }`}
                                    aria-label={t('language.switcherLabel', { language: language.label })}
                                >
                                    {language.label}
                                </button>
                            ))}
                        </div>
                        <Link to="/kontakt" className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-center">
                            {t('buttons.bookAppointment')}
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
};

export default LandingHeader;
