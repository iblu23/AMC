/**
 * Medical Schema.org Structured Data Builders
 *
 * Type-safe JSON-LD builders for all Schema.org types required by the
 * Art Medical Center SEO system. Validates against Google Rich Results.
 *
 * @see https://schema.org/MedicalClinic
 * @see https://schema.org/Physician
 * @see https://schema.org/MedicalProcedure
 * @see https://schema.org/FAQPage
 * @see https://schema.org/BreadcrumbList
 */

import {
    SEO_CONFIG,
    buildCanonicalUrl,
    buildImageUrl,
    type DoctorProfile,
    type ProcedureDefinition,
} from './seoConfig';

// ─── Types ──────────────────────────────────────────────────────────────────────

export type JsonLd = Record<string, unknown>;

export interface BreadcrumbItem {
    name: string;
    url: string;
}

export interface ArticleMeta {
    title: string;
    description: string;
    slug: string;
    publishedDate: string;
    modifiedDate?: string;
    authorName: string;
    authorSlug?: string;
    reviewerName?: string;
    image?: string;
    keywords?: string[];
}

export interface FAQItem {
    question: string;
    answer: string;
}

// ─── MedicalClinic Schema ───────────────────────────────────────────────────────

export function buildMedicalClinicSchema(): JsonLd {
    const { clinic } = SEO_CONFIG;

    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
        name: clinic.name,
        alternateName: clinic.legalName,
        description: SEO_CONFIG.defaultDescription,
        url: SEO_CONFIG.siteUrl,
        telephone: clinic.phone,
        email: clinic.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        openingHoursSpecification: clinic.openingHours.map((hours) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: hours.dayOfWeek,
            opens: hours.opens,
            closes: hours.closes,
        })),
        priceRange: clinic.priceRange,
        currenciesAccepted: clinic.currenciesAccepted.join(', '),
        paymentAccepted: clinic.paymentAccepted.join(', '),
        medicalSpecialty: clinic.medicalSpecialties,
        image: buildImageUrl(clinic.image),
        logo: clinic.logo,
        hasMap: clinic.mapUrl,
        sameAs: clinic.socialLinks.map((link) => link.url),
        founder: {
            '@type': 'Person',
            name: 'dr n. med. Artur Śliwiński',
            jobTitle: 'Specialist in Plastic, Reconstructive and Aesthetic Surgery',
        },
        foundingDate: clinic.foundingDate,
        areaServed: [
            {
                '@type': 'Country',
                name: 'Poland',
            },
            {
                '@type': 'Country',
                name: 'Germany',
            },
            {
                '@type': 'GeoCircle',
                geoMidpoint: {
                    '@type': 'GeoCoordinates',
                    latitude: clinic.geo.latitude,
                    longitude: clinic.geo.longitude,
                },
                geoRadius: '500 km',
            },
        ],
        isAcceptingNewPatients: true,
        availableService: clinic.medicalSpecialties.map((specialty) => ({
            '@type': 'MedicalTherapy',
            name: specialty,
        })),
    };
}

// ─── LocalBusiness Schema (extended) ────────────────────────────────────────────

export function buildLocalBusinessSchema(): JsonLd {
    const { clinic } = SEO_CONFIG;

    return {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        '@id': `${SEO_CONFIG.siteUrl}/#local-business`,
        name: clinic.name,
        description: SEO_CONFIG.defaultDescription,
        url: SEO_CONFIG.siteUrl,
        telephone: clinic.phone,
        email: clinic.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        openingHoursSpecification: clinic.openingHours.map((hours) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: hours.dayOfWeek,
            opens: hours.opens,
            closes: hours.closes,
        })),
        priceRange: clinic.priceRange,
        image: buildImageUrl(clinic.image),
        logo: clinic.logo,
        hasMap: clinic.mapUrl,
        sameAs: clinic.socialLinks.map((link) => link.url),
    };
}

// ─── Physician Schema ───────────────────────────────────────────────────────────

export function buildPhysicianSchema(doctor: DoctorProfile): JsonLd {
    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': `${SEO_CONFIG.siteUrl}/zespol/${doctor.slug}`,
        name: doctor.name,
        jobTitle: doctor.title,
        description: doctor.description,
        url: buildCanonicalUrl(`/zespol/${doctor.slug}`),
        medicalSpecialty: doctor.medicalSpecialty.map((specialty) => ({
            '@type': 'MedicalSpecialty',
            name: specialty,
        })),
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
            name: SEO_CONFIG.clinic.name,
        },
    };

    if (doctor.image) {
        schema.image = buildImageUrl(doctor.image);
    }

    if (doctor.education) {
        schema.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical Degree',
            name: doctor.education,
        };
    }

    if (doctor.affiliations?.length) {
        schema.affiliation = doctor.affiliations.map((org) => ({
            '@type': 'Organization',
            name: org,
        }));
    }

    if (doctor.yearsOfExperience) {
        schema.knowsAbout = doctor.medicalSpecialty;
        (schema as Record<string, unknown>)['experienceYears'] = doctor.yearsOfExperience;
    }

    if (doctor.medicalLicense) {
        schema.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical License',
            name: doctor.medicalLicense,
        };
    }

    return schema;
}

// ─── MedicalProcedure Schema ────────────────────────────────────────────────────

export function buildMedicalProcedureSchema(procedure: ProcedureDefinition): JsonLd {
    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        '@id': `${SEO_CONFIG.siteUrl}/zabiegi/${procedure.slug}`,
        name: procedure.nameEn,
        alternateName: procedure.name,
        description: procedure.description,
        url: buildCanonicalUrl(`/zabiegi/${procedure.slug}`),
        procedureType: 'https://schema.org/SurgicalProcedure',
        status: 'https://schema.org/ActiveActionStatus',
        performedBy: {
            '@type': 'Physician',
            name: 'dr n. med. Artur Śliwiński',
            '@id': `${SEO_CONFIG.siteUrl}/zespol/dr-artur-sliwinski`,
        },
        howPerformed: {
            '@type': 'MedicalClinic',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
            name: SEO_CONFIG.clinic.name,
        },
    };

    if (procedure.bodyLocation) {
        schema.bodyLocation = {
            '@type': 'AnatomicalStructure',
            name: procedure.bodyLocation,
        };
    }

    if (procedure.preparation) {
        schema.preparation = procedure.preparation;
    }

    if (procedure.followUp) {
        schema.followup = procedure.followUp;
    }

    if (procedure.risks?.length) {
        schema.risks = procedure.risks.join('; ');
    }

    if (procedure.expectedResults) {
        schema.expectedPrognosis = procedure.expectedResults;
    }

    if (procedure.image) {
        schema.image = buildImageUrl(procedure.image);
    }

    return schema;
}

// ─── FAQPage Schema ─────────────────────────────────────────────────────────────

export function buildFAQSchema(faqs: FAQItem[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };
}

// ─── BreadcrumbList Schema ──────────────────────────────────────────────────────

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

// ─── MedicalWebPage / Article Schema ────────────────────────────────────────────

export function buildArticleSchema(article: ArticleMeta): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        headline: article.title,
        description: article.description,
        url: buildCanonicalUrl(`/aktualnosci/${article.slug}`),
        datePublished: article.publishedDate,
        dateModified: article.modifiedDate || article.publishedDate,
        author: {
            '@type': 'Person',
            name: article.authorName,
            ...(article.authorSlug
                ? { url: buildCanonicalUrl(`/zespol/${article.authorSlug}`) }
                : {}),
        },
        ...(article.reviewerName
            ? {
                  reviewedBy: {
                      '@type': 'Physician',
                      name: article.reviewerName,
                  },
              }
            : {}),
        publisher: {
            '@type': 'Organization',
            name: SEO_CONFIG.clinic.name,
            logo: {
                '@type': 'ImageObject',
                url: SEO_CONFIG.clinic.logo,
            },
        },
        image: article.image ? buildImageUrl(article.image) : SEO_CONFIG.defaultImage,
        inLanguage: 'pl-PL',
        isPartOf: {
            '@type': 'WebSite',
            name: SEO_CONFIG.siteName,
            url: SEO_CONFIG.siteUrl,
        },
        ...(article.keywords?.length ? { keywords: article.keywords.join(', ') } : {}),
        about: {
            '@type': 'MedicalSpecialty',
            name: 'Plastic Surgery',
        },
        lastReviewed: article.modifiedDate || article.publishedDate,
        medicalAudience: {
            '@type': 'MedicalAudience',
            audienceType: 'Patient',
        },
    };
}

// ─── WebSite Schema (for sitelinks search) ──────────────────────────────────────

export function buildWebSiteSchema(): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SEO_CONFIG.siteUrl}/#website`,
        name: SEO_CONFIG.siteName,
        alternateName: SEO_CONFIG.siteNameShort,
        url: SEO_CONFIG.siteUrl,
        publisher: {
            '@type': 'Organization',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
        },
        inLanguage: ['pl-PL', 'en-US', 'de-DE'],
    };
}

// ─── ImageGallery Schema ────────────────────────────────────────────────────────

export function buildImageGallerySchema(images: { url: string; caption: string }[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        name: 'Before & After Gallery – Art Medical Center',
        description:
            'Before and after photos of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC.',
        url: buildCanonicalUrl('/galeria'),
        image: images.map((img) => ({
            '@type': 'ImageObject',
            contentUrl: buildImageUrl(img.url),
            caption: img.caption,
        })),
        isPartOf: {
            '@type': 'WebSite',
            '@id': `${SEO_CONFIG.siteUrl}/#website`,
        },
    };
}

// ─── Organization Schema (for E-E-A-T) ─────────────────────────────────────────

export function buildOrganizationSchema(): JsonLd {
    const { clinic } = SEO_CONFIG;

    return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${SEO_CONFIG.siteUrl}/#organization`,
        name: clinic.name,
        legalName: clinic.legalName,
        url: SEO_CONFIG.siteUrl,
        logo: clinic.logo,
        contactPoint: {
            '@type': 'ContactPoint',
            telephone: clinic.phone,
            email: clinic.email,
            contactType: 'customer service',
            areaServed: ['PL', 'DE', 'GB'],
            availableLanguage: ['Polish', 'English', 'German'],
        },
        sameAs: clinic.socialLinks.map((link) => link.url),
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
    };
}
