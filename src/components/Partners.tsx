import { getTranslations } from 'next-intl/server';
import PartnersClient, { type PartnerLogoData } from './PartnersClient';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const partnerLogos: PartnerLogoData[] = [
    { name: 'EACS', src: '/partners/EACS.jpg', alt: 'European Academy of Cosmetic Surgery' },
    {
        name: 'Aesthetik Institut Berlin',
        src: '/partners/Logo-3-Aesthetik-Institut-Berlin.png',
        alt: 'Aesthetik Institut Berlin',
    },
    { name: 'PTLO', src: '/partners/PTLO.png', alt: 'PTLO' },
    {
        name: 'IPRAS',
        src: '/partners/ipras.jpg',
        alt: 'International Confederation for Plastic Reconstructive and Aesthetic Surgery',
    },
    {
        name: 'SICPRE',
        src: '/partners/logo-orizzontale.svg',
        alt: 'SICPRE - Italian Society of Plastic Reconstructive and Aesthetic Surgery',
    },
    { name: 'Partner', src: '/partners/logo.png', alt: 'Partner Organization' },
    {
        name: 'PTChPRiE',
        src: '/partners/logo.svg',
        alt: 'Polish Society of Plastic, Reconstructive and Aesthetic Surgery',
    },
    { name: 'Orthosport', src: '/partners/orthosport-logo-poziom.png', alt: 'Orthosport' },
];

const Partners = async () => {
    const t = await getTranslations();

    return (
        <PartnersClient
            partnerLogos={partnerLogos}
            copy={{
                label: t('partners.label'),
                title: t('partners.title'),
                description: t('partners.description'),
            }}
        />
    );
};

export default Partners;
