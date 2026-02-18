const BASE_URL = 'https://artmedicalcenter.pl';

interface BreadcrumbItem {
    name: string;
    url: string;
}

export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.name,
            item: `${BASE_URL}${item.url}`,
        })),
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

interface MedicalProcedureProps {
    name: string;
    description: string | null;
    category: string | null;
    price: number;
    currency: string;
    durationMinutes: number | null;
    imageUrl: string | null;
}

export function MedicalProcedureJsonLd({
    name,
    description,
    category,
    price,
    currency,
    durationMinutes,
    imageUrl,
}: MedicalProcedureProps) {
    const plainDesc = description
        ? description.replace(/<[^>]*>/g, '').slice(0, 300)
        : name;

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        name,
        description: plainDesc,
        procedureType: 'https://schema.org/SurgicalProcedure',
        bodyLocation: category || undefined,
        howPerformed: durationMinutes ? `Duration: ${durationMinutes} minutes` : undefined,
        image: imageUrl ? `${BASE_URL}${imageUrl}` : undefined,
        offers: {
            '@type': 'Offer',
            price: price.toString(),
            priceCurrency: currency,
            availability: 'https://schema.org/InStock',
        },
        provider: {
            '@id': 'https://artmedicalcenter.pl/#clinic',
        },
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

interface FaqItem {
    question: string;
    answer: string;
}

export function FaqJsonLd({ items }: { items: FaqItem[] }) {
    if (items.length === 0) return null;

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}
