import { useState, useEffect, memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOptimizedScroll } from '../hooks/useOptimizedScroll';
import { useNavigationScroll } from '../hooks/useNavigationScroll';
import PrefetchLink from './PrefetchLink';
import logo from '../../icons/logo.png';

const LandingHeader = memo(() => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const location = useLocation();
    const { t, i18n } = useTranslation();

    // Navigation scrolling hook for desktop
    const desktopNavScroll = useNavigationScroll({
        isMenuOpen: false, // Desktop nav is always visible
        enableHoverScroll: true,
        enableTouchScroll: false,
    });

    // Navigation scrolling hook for mobile
    const mobileNavScroll = useNavigationScroll({
        isMenuOpen,
        enableHoverScroll: false,
        enableTouchScroll: true,
    });

    // Close menu when route changes
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location]);

    const availableLanguages = [
        { code: 'pl', label: t('language.pl'), flag: '🇵🇱' },
        { code: 'en', label: t('language.en'), flag: '🇬🇧' },
        { code: 'de', label: t('language.de'), flag: '🇩🇪' },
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
        { labelKey: 'nav.consultation', href: '/konsultacja' },
    ];

    const handleLanguageChange = (language: string) => {
        i18n.changeLanguage(language);
        setIsMenuOpen(false);
    };

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 surface-elevated theme-navbar ${
                scrolled ? 'py-3.5 shadow-lg shadow-primary/10' : 'py-5'
            }`}
        >
            <div className="w-full mx-auto px-4 sm:px-8 lg:px-12">
                <div className="relative px-5 py-2.5">
                    <div className="relative flex justify-between items-center">
                        <div className="flex-shrink-0 -mt-1">
                            <Link to="/" className="flex items-center">
                                <img src={logo} alt="Art Medical Center" className="h-10 w-auto" />
                            </Link>
                        </div>

                        {/* Desktop Navigation */}
                        <nav
                            ref={desktopNavScroll.navRef}
                            aria-label="Main navigation"
                            className={`hidden lg:flex items-center space-x-3 xl:space-x-5 nav-scrollable nav-scrollable-desktop ${
                                desktopNavScroll.isScrollable ? 'is-scrollable' : ''
                            } ${desktopNavScroll.scrollState.isScrolling ? 'is-scrolling' : ''}`}
                        >
                            {/* Scroll indicators for desktop */}
                            {desktopNavScroll.isScrollable && (
                                <>
                                    <div
                                        className={`nav-scroll-indicator nav-scroll-indicator-top ${
                                            desktopNavScroll.scrollState.scrollTop > 10
                                                ? 'hidden'
                                                : ''
                                        }`}
                                    />
                                    <div
                                        className={`nav-scroll-indicator nav-scroll-indicator-bottom ${
                                            desktopNavScroll.scrollState.scrollTop +
                                                desktopNavScroll.scrollState.clientHeight >=
                                            desktopNavScroll.scrollState.scrollHeight - 10
                                                ? 'hidden'
                                                : ''
                                        }`}
                                    />
                                </>
                            )}
                            {navItems.map((item) => (
                                <PrefetchLink
                                    key={item.href}
                                    to={item.href}
                                    className={`px-2.5 py-1.5 rounded-full text-lg font-bold whitespace-nowrap transition-all duration-200 ${
                                        location.pathname === item.href
                                            ? 'bg-primary text-white'
                                            : 'text-black hover:text-black transition-colors'
                                    }`}
                                >
                                    {t(item.labelKey)}
                                </PrefetchLink>
                            ))}
                        </nav>

                        <div className="flex items-center space-x-4 xl:space-x-6">
                            <div className="hidden md:flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 p-1">
                                {availableLanguages.map((language) => (
                                    <button
                                        key={language.code}
                                        onClick={() => handleLanguageChange(language.code)}
                                        className={`px-3 py-1 text-base font-bold rounded-full transition-colors ${
                                            currentLanguage === language.code
                                                ? 'bg-primary text-white'
                                                : 'text-primary/70 hover:text-primary'
                                        }`}
                                        aria-label={t('language.switcherLabel', {
                                            language: language.label,
                                        })}
                                    >
                                        {language.flag}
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

                            <div className="cta-animated-border group hidden md:inline-block transition-transform duration-300 hover:scale-105">
                                <Link
                                    to="/kontakt"
                                    className="btn-premium inline-flex items-center justify-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white/80 group-hover:text-white transition-colors duration-300 shadow-lg shadow-primary/20 min-w-[240px] text-center hover:bg-primary/90 hover:shadow-primary/30"
                                >
                                    {t('buttons.bookAppointment')}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation */}
            {isMenuOpen && (
                <div id="mobile-menu" className="lg:hidden mx-4 mt-2 p-6 rounded-3xl surface-glass">
                    <div className="relative">
                        {/* Scroll indicators for mobile */}
                        {mobileNavScroll.isScrollable && (
                            <>
                                <div
                                    className={`nav-scroll-indicator nav-scroll-indicator-top ${
                                        mobileNavScroll.scrollState.scrollTop > 10 ? 'hidden' : ''
                                    }`}
                                />
                                <div
                                    className={`nav-scroll-indicator nav-scroll-indicator-bottom ${
                                        mobileNavScroll.scrollState.scrollTop +
                                            mobileNavScroll.scrollState.clientHeight >=
                                        mobileNavScroll.scrollState.scrollHeight - 10
                                            ? 'hidden'
                                            : ''
                                    }`}
                                />
                            </>
                        )}
                        <nav
                            ref={mobileNavScroll.navRef}
                            aria-label="Mobile navigation"
                            className={`flex flex-col space-y-4 nav-scrollable nav-scrollable-mobile ${
                                mobileNavScroll.isScrollable ? 'is-scrollable' : ''
                            } ${mobileNavScroll.scrollState.isScrolling ? 'is-scrolling' : ''}`}
                        >
                            {navItems.map((item) => (
                                <PrefetchLink
                                    key={item.href}
                                    to={item.href}
                                    className={`text-2xl font-bold py-2 ${
                                        location.pathname === item.href
                                            ? 'text-primary'
                                            : 'text-primary/80'
                                    }`}
                                >
                                    {t(item.labelKey)}
                                </PrefetchLink>
                            ))}
                            <div className="flex items-center justify-between gap-2">
                                {availableLanguages.map((language) => (
                                    <button
                                        key={language.code}
                                        onClick={() => handleLanguageChange(language.code)}
                                        className={`flex-1 py-3 rounded-xl text-lg font-bold ${
                                            currentLanguage === language.code
                                                ? 'bg-primary text-white'
                                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                        }`}
                                        aria-label={t('language.switcherLabel', {
                                            language: language.label,
                                        })}
                                    >
                                        {language.flag}
                                    </button>
                                ))}
                            </div>
                            <div className="cta-animated-border w-full">
                                <Link
                                    to="/kontakt"
                                    className="block w-full py-4 bg-primary text-white rounded-2xl text-lg font-bold text-center"
                                >
                                    {t('buttons.bookAppointment')}
                                </Link>
                            </div>
                        </nav>
                    </div>
                </div>
            )}
        </header>
    );
});

LandingHeader.displayName = 'LandingHeader';

export default LandingHeader;
