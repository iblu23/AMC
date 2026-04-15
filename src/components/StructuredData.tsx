/**
 * StructuredData Component
 *
 * Lightweight JSON-LD injection component for pages that need structured data
 * but inherit meta tags from the parent SEO component.
 *
 * Usage:
 *   <StructuredData data={buildMedicalClinicSchema()} />
 *   <StructuredData data={[schema1, schema2]} />
 */

import type { JsonLd } from '@/lib/medicalSchema';
import { combineSchemas } from '@/lib/medicalSchema';
import { serializeJsonLd } from '@/lib/jsonLd';
import Script from 'next/script';

interface StructuredDataProps {
    /** Single JSON-LD object or array of objects */
    data: JsonLd | JsonLd[];
    /** Optional test ID for validation */
    testId?: string;
    /** Optional CSP nonce for script tags */
    nonce?: string;
    /** Render one merged @graph script instead of multiple script tags */
    combine?: boolean;
    /** Stable script id for deduping and client-side route updates */
    scriptId?: string;
}

export const StructuredData = ({
    data,
    testId,
    nonce,
    combine = false,
    scriptId,
}: StructuredDataProps) => {
    const schemas = Array.isArray(data) ? data : [data];

    if (combine) {
        const mergedSchema = combineSchemas(schemas);

        return (
            <Script
                id={scriptId ?? `structured-data-${testId ?? 'schema'}`}
                nonce={nonce}
                strategy="beforeInteractive"
                type="application/ld+json"
            >
                {serializeJsonLd(mergedSchema)}
            </Script>
        );
    }

    return (
        <>
            {schemas.map((schema, index) => (
                <script
                    key={`structured-data-${testId ?? 'schema'}-${index}`}
                    nonce={nonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}
        </>
    );
};

export default StructuredData;
