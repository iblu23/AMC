import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import type { ProcedureDefinition } from '@/lib/seoConfig';
import {
    type LocationData,
    type LocationFAQItem,
    type LocationTestimonialData,
    buildLocationPageSchema,
    combineSchemas,
    generateJsonLdScript,
} from '@/lib/medicalSchema';
import { getLocationHubData } from '@/server/services/locationIntersectionService';

export const revalidate = 600;

function mapLocationData(location: {
    id: number;
    name: string;
    slug: string;
    type: 'city' | 'region' | 'country' | 'metro_area' | 'district';
    country: string;
    country_code: string;
    region: string | null;
    region_code: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
}): LocationData {
    return {
        id: location.id,
        name: location.name,
        slug: location.slug,
        type: location.type,
        country: location.country,
        countryCode: location.country_code,
        region: location.region || undefined,
        regionCode: location.region_code || undefined,
        distanceFromClinicKm: location.distance_from_clinic_km || undefined,
        parkingInfo: location.parking_info || undefined,
        publicTransportInfo: location.public_transport_info || undefined,
        accommodationInfo: location.accommodation_info || undefined,
        nearbyLandmarks: location.nearby_landmarks || undefined,
    };
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const data = await getLocationHubData(slug, locale);

    if (!data) {
        return generatePageMetadata({
            title: 'Lokalizacja',
            description: 'Strona lokalizacji kliniki',
            canonical: `/locations/${slug}`,
            noIndex: true,
            locale,
        });
    }

    const description =
        data.location.meta_description ||
        `Kompleksowa oferta medyczna dla pacjentów z ${data.location.name}: zabiegi, specjaliści i treści edukacyjne.`;

    return generatePageMetadata({
        title: data.location.meta_title || `Art Medical Center — ${data.location.name}`,
        description,
        canonical: `/locations/${data.location.slug}`,
        keywords: [
            data.location.name,
            data.location.country,
            'procedures',
            'staff',
            'medical clinic',
        ],
        locale,
        medical: {
            contentType: 'LocationHub',
            reviewedBy: 'Art Medical Center Medical Team',
        },
    });
}

export default async function LocationHubPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const data = await getLocationHubData(slug, locale);

    if (!data) {
        notFound();
    }

    const locationData = mapLocationData(data.location);

    const procedures: ProcedureDefinition[] = data.procedures.map((procedure) => ({
        id: String(procedure.id),
        slug: procedure.slug,
        name: procedure.name,
        nameEn: procedure.name,
        category: 'chirurgia-ogolna',
        description: procedure.description || procedure.name,
        keywords: [procedure.name.toLowerCase(), data.location.name.toLowerCase()],
    }));

    const testimonials: LocationTestimonialData[] = data.testimonials.map((item) => ({
        id: item.id,
        patientName: item.patient_name,
        patientLocation: item.patient_location || data.location.name,
        procedureName: item.procedure_name || 'Consultation',
        content: item.content,
        rating: item.rating || 5,
        datePublished: item.published_at || new Date().toISOString().slice(0, 10),
        travelDistanceKm: item.travel_distance_km || undefined,
    }));

    const faqs: LocationFAQItem[] = data.faqs.map((faq) => ({
        question: faq.question,
        answer: faq.answer,
        category: faq.category || undefined,
    }));

    const schemaGraph = buildLocationPageSchema({
        location: locationData,
        procedures,
        testimonials,
        faqs,
        averageRating:
            testimonials.length > 0
                ? testimonials.reduce((sum, item) => sum + item.rating, 0) / testimonials.length
                : undefined,
        reviewCount: testimonials.length || undefined,
    });

    const jsonLdScript = generateJsonLdScript(combineSchemas(schemaGraph), cspNonce);

    return (
        <div className="min-h-screen pt-28 pb-20">
            <div dangerouslySetInnerHTML={{ __html: jsonLdScript }} />
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {data.location.meta_title || `Art Medical Center — ${data.location.name}`}
                </h1>
                <p className="mt-4 text-foreground/80 leading-relaxed">
                    {data.location.meta_description ||
                        `Strefa pacjenta dla lokalizacji ${data.location.name}.`}
                </p>

                <section className="mt-10">
                    <h2 className="text-2xl font-semibold text-foreground">Dostępne zabiegi</h2>
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                        {data.procedures.map((procedure) => (
                            <Link
                                key={procedure.id}
                                href={`/${locale}/zabiegi/${procedure.slug}/${data.location.slug}`}
                                className="rounded-xl border border-transparent bg-card p-4"
                            >
                                <h3 className="font-medium text-foreground">{procedure.name}</h3>
                                {procedure.description ? (
                                    <p className="mt-2 text-sm text-foreground/70 line-clamp-3">
                                        {procedure.description}
                                    </p>
                                ) : null}
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="mt-10">
                    <h2 className="text-2xl font-semibold text-foreground">Specjaliści</h2>
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                        {data.staff.map((member) => (
                            <Link
                                key={member.id}
                                href={`/${locale}/staff/${member.slug}/${data.location.slug}`}
                                className="rounded-xl border border-transparent bg-card p-4"
                            >
                                <h3 className="font-medium text-foreground">{member.name}</h3>
                                <p className="mt-1 text-sm text-foreground/70">
                                    {member.specialization || member.title}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="mt-10">
                    <h2 className="text-2xl font-semibold text-foreground">Powiązane artykuły</h2>
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                        {data.articles.map((article) => (
                            <Link
                                key={article.id}
                                href={`/${locale}/blog/${article.slug}/${data.location.slug}`}
                                className="rounded-xl border border-transparent bg-card p-4"
                            >
                                <h3 className="font-medium text-foreground">{article.title}</h3>
                                {article.excerpt ? (
                                    <p className="mt-2 text-sm text-foreground/70 line-clamp-3">
                                        {article.excerpt}
                                    </p>
                                ) : null}
                            </Link>
                        ))}
                    </div>
                </section>
            </section>
        </div>
    );
}
