import { useState, useEffect, memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOptimizedScroll } from '../hooks/useOptimizedScroll';
import logo from '../../icons/logo.png';

const LandingHeader = memo(() => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const location = useLocation();
    const { t, i18n } = useTranslation();

    // Close menu when route changes
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location]);

    const availableLanguages = [
        { code: 'pl', label: t('language.pl') },
        { code: 'en', label: t('language.en') },
        { code: 'de', label: t('language.de') },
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
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-gradient-medical/80 backdrop-blur-sm ${
                scrolled ? 'py-4 shadow-lg shadow-primary/10' : 'py-6'
            }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="relative px-6 py-3">
                    {/* Visual border overlay - decorative only, no layout impact */}
                    <div
                        className={`absolute inset-0 rounded-full pointer-events-none transition-all duration-300 ${
                            scrolled ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                        }`}
                        style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            backdropFilter: 'blur(12px)',
                            WebkitBackdropFilter: 'blur(12px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
                        }}
                    />

                    <div className="relative flex justify-between items-center">
                        <div className="flex-shrink-0 -ml-2 -mt-1">
                            <Link to="/" className="flex items-center">
                                <img src={logo} alt="Art Medical Center" className="h-10 w-auto" />
                            </Link>
                        </div>

                        {/* Desktop Navigation */}
                        <nav
                            aria-label="Main navigation"
                            className="hidden lg:flex items-center space-x-1"
                        >
                            {navItems.map((item) => (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    className={`px-3 py-2 rounded-full text-base font-bold whitespace-nowrap transition-all duration-200 ${
                                        location.pathname === item.href
                                            ? 'bg-primary text-white'
                                            : 'text-primary/80 hover:text-primary transition-colors'
                                    }`}
                                >
                                    {t(item.labelKey)}
                                </Link>
                            ))}
                        </nav>

                        <div className="flex items-center space-x-4">
                            <div className="hidden md:flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 p-1">
                                {availableLanguages.map((language) => (
                                    <button
                                        key={language.code}
                                        onClick={() => handleLanguageChange(language.code)}
                                        className={`px-3 py-1 text-sm font-bold rounded-full transition-colors ${
                                            currentLanguage === language.code
                                                ? 'bg-primary text-white'
                                                : 'text-primary/70 hover:text-primary'
                                        }`}
                                        aria-label={t('language.switcherLabel', {
                                            language: language.label,
                                        })}
                                    >
                                        {language.code.toUpperCase()}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="lg:hidden p-2 text-slate-700 dark:text-slate-200 transition-colors"
                                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                                aria-expanded={isMenuOpen}
                                aria-controls="mobile-menu"
                            >
                                {isMenuOpen ? (
                                    <X size={24} aria-hidden="true" />
                                ) : (
                                    <Menu size={24} aria-hidden="true" />
                                )}
                            </button>

                            <Link
                                to="/kontakt"
                                className="hidden md:flex items-center justify-center whitespace-nowrap px-6 py-2.5 bg-primary text-white rounded-full font-bold text-base transition-all shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:scale-105"
                            >
                                {t('buttons.bookAppointment')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation */}
            {isMenuOpen && (
                <div id="mobile-menu" className="lg:hidden mx-4 mt-2 p-6 rounded-3xl glass">
                    <nav aria-label="Mobile navigation" className="flex flex-col space-y-4">
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                to={item.href}
                                className={`text-xl font-bold py-2 ${
                                    location.pathname === item.href
                                        ? 'text-primary'
                                        : 'text-primary/80'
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
                                    className={`flex-1 py-3 rounded-xl font-bold ${
                                        currentLanguage === language.code
                                            ? 'bg-primary text-white'
                                            : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                    }`}
                                    aria-label={t('language.switcherLabel', {
                                        language: language.label,
                                    })}
                                >
                                    {language.label}
                                </button>
                            ))}
                        </div>
                        <Link
                            to="/kontakt"
                            className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-center"
                        >
                            {t('buttons.bookAppointment')}
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
});

LandingHeader.displayName = 'LandingHeader';

export default LandingHeader;
