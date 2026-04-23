export type HeaderNavItem = {
    href: string;
    label: string;
    skipLocalePrefix?: boolean;
};

export type HeaderLanguage = {
    code: 'pl' | 'en' | 'de';
    label: string;
    flag: string;
};

export type HeaderA11yLabels = {
    openMenu: string;
    closeMenu: string;
    switcher: string;
    primaryNav: string;
    logoLink: string;
};

export type HeaderLabels = {
    navItems: HeaderNavItem[];
    ctaLabel: string;
    ctaHref: string;
    languages: HeaderLanguage[];
    a11y: HeaderA11yLabels;
};
