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
import { serializeJsonLd } from '@/lib/jsonLd';

interface StructuredDataProps {
    /** Single JSON-LD object or array of objects */
    data: JsonLd | JsonLd[];
    /** Optional test ID for validation */
    testId?: string;
}

export const StructuredData = ({ data, testId }: StructuredDataProps) => {
    const schemas = Array.isArray(data) ? data : [data];

    return (
        <>
            {schemas.map((schema, index) => (
                <script
                    key={`structured-data-${testId || index}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}
        </>
    );
};

export default StructuredData;
