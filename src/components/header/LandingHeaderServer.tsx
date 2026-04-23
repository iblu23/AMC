import { getTranslations } from 'next-intl/server';
import LandingHeaderClient from './LandingHeaderClient';
import type { HeaderLabels } from './types';

const NAV_ITEM_HREFS: { href: string; key: string }[] = [
    { href: '/nasze-centrum', key: 'nav.about' },
    { href: '/zespol', key: 'nav.team' },
    { href: '/zabiegi', key: 'nav.procedures' },
    { href: '/dla-pacjentow', key: 'nav.patients' },
    { href: '/cennik', key: 'nav.pricing' },
    { href: '/aktualnosci', key: 'nav.news' },
    { href: '/galeria', key: 'nav.gallery' },
    { href: '/kontakt', key: 'nav.contact' },
];

export default async function LandingHeaderServer() {
    const t = await getTranslations();

    const labels: HeaderLabels = {
        navItems: NAV_ITEM_HREFS.map(({ href, key }) => ({
            href,
            label: t(key),
        })),
        ctaLabel: t('buttons.bookAppointment'),
        ctaHref: '/konsultacje',
        languages: [
            { code: 'pl', label: t('language.pl'), flag: '🇵🇱' },
            { code: 'en', label: t('language.en'), flag: '🇬🇧' },
            { code: 'de', label: t('language.de'), flag: '🇩🇪' },
        ],
        a11y: {
            openMenu: t('a11y.openMenu'),
            closeMenu: t('a11y.closeMenu'),
            switcher: t('language.switcherLabel', { language: '' }).trim(),
            primaryNav: t('a11y.primaryNav'),
            logoLink: t('a11y.logoLink'),
        },
    };

    return <LandingHeaderClient labels={labels} />;
}
