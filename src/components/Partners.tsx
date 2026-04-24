import { getTranslations } from 'next-intl/server';
import PartnersClient from './PartnersClient';
import { PARTNER_LOGOS } from '@/components/home/partnerLogosData';

const Partners = async () => {
    const t = await getTranslations();

    return (
        <PartnersClient
            partnerLogos={PARTNER_LOGOS}
            copy={{
                label: t('partners.label'),
                title: t('partners.title'),
                description: t('partners.description'),
            }}
        />
    );
};

export default Partners;
