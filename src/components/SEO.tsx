import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';

interface SEOProps {
    title: string;
    description: string;
    image?: string;
    type?: string;
    schema?: Record<string, unknown>;
    canonical?: string;
}

export const SEO = ({
    title,
    description,
    image = '/images/brand/og-image.jpg',
    type = 'website',
    schema,
    canonical,
}: SEOProps) => {
    const { i18n } = useTranslation();
    const siteUrl = 'https://artmedicalcenter.eu';
    const fullTitle = `${title} | Art Medical Center`;
    const currentUrl =
        canonical || (typeof window !== 'undefined' ? window.location.href : siteUrl);
    const imageUrl = image.startsWith('http') ? image : `${siteUrl}${image}`;

    const langToLocale: Record<string, string> = {
        pl: 'pl_PL',
        en: 'en_US',
        de: 'de_DE',
    };
    const currentLocale = langToLocale[i18n.language] || 'pl_PL';

    return (
        <Helmet>
            {/* Primary Meta Tags */}
            <title>{fullTitle}</title>
            <meta name="title" content={fullTitle} />
            <meta name="description" content={description} />

            {/* Open Graph / Facebook */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={currentUrl} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:image" content={imageUrl} />
            <meta property="og:site_name" content="Art Medical Center" />
            <meta property="og:locale" content={currentLocale} />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={currentUrl} />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={imageUrl} />

            {/* Canonical URL */}
            <link rel="canonical" href={currentUrl} />

            {/* JSON-LD Structured Data */}
            {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
        </Helmet>
    );
};
