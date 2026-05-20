/**
 * Schema Registry Service
 *
 * Centralized repository for all JSON-LD schemas. Provides CRUD operations,
 * validation, templating, and inheritance for structured data across the site.
 *
 * @module domains/seo/services/schemaRegistry
 */

import { db } from '@/db/drizzle';
import { jsonLdSchemas, pageSeoOverrides } from '@/db/schema';
import { eq, and, desc, asc, sql, inArray } from 'drizzle-orm';
import { log } from '@/lib/logger';

import type {
    SchemaType,
    SchemaTemplate,
    JsonLdSchemaEntry,
    SupportedLocale,
    SeoValidationResult,
} from '../types/seoCommandCenter';

// ============================================================================
// Schema Templates - Pre-defined Medical Industry Schemas
// ============================================================================

export const SCHEMA_TEMPLATES: SchemaTemplate[] = [
    {
        id: 'medical-clinic-default',
        type: 'MedicalClinic',
        name: 'Medical Clinic (Default)',
        description:
            'Standard medical clinic structured data with location, contact, and services.',
        category: 'medical',
        properties: [
            {
                name: '@context',
                type: 'string',
                required: true,
                description: 'Schema.org context',
                example: 'https://schema.org',
            },
            {
                name: '@type',
                type: 'string',
                required: true,
                description: 'Schema type',
                example: 'MedicalClinic',
            },
            {
                name: 'name',
                type: 'string',
                required: true,
                description: 'Clinic name',
                example: 'Art Medical Center',
            },
            {
                name: 'description',
                type: 'string',
                required: true,
                description: 'Clinic description',
            },
            { name: 'url', type: 'url', required: true, description: 'Website URL' },
            { name: 'logo', type: 'url', required: false, description: 'Logo image URL' },
            { name: 'image', type: 'url', required: false, description: 'Main clinic image' },
            { name: 'telephone', type: 'string', required: true, description: 'Phone number' },
            { name: 'email', type: 'string', required: false, description: 'Email address' },
            {
                name: 'address',
                type: 'object',
                required: true,
                description: 'Postal address object',
            },
            { name: 'geo', type: 'object', required: false, description: 'Geo coordinates' },
            {
                name: 'openingHoursSpecification',
                type: 'array',
                required: false,
                description: 'Business hours',
            },
            {
                name: 'priceRange',
                type: 'string',
                required: false,
                description: 'Price range indicator ($-$$$$)',
            },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'MedicalClinic',
            '@id': '{{siteUrl}}/#medicalclinic',
            name: '{{clinicName}}',
            description: '{{clinicDescription}}',
            url: '{{siteUrl}}',
            logo: '{{logoUrl}}',
            image: '{{clinicImageUrl}}',
            telephone: '{{phone}}',
            email: '{{email}}',
            address: {
                '@type': 'PostalAddress',
                streetAddress: '{{streetAddress}}',
                addressLocality: '{{city}}',
                addressRegion: '{{region}}',
                postalCode: '{{postalCode}}',
                addressCountry: '{{country}}',
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: '{{latitude}}',
                longitude: '{{longitude}}',
            },
            openingHoursSpecification: [
                {
                    '@type': 'OpeningHoursSpecification',
                    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                    opens: '09:00',
                    closes: '19:00',
                },
            ],
            priceRange: '$$$',
            medicalSpecialty: [
                { '@type': 'MedicalSpecialty', name: 'Plastic Surgery' },
                { '@type': 'MedicalSpecialty', name: 'Aesthetic Medicine' },
            ],
        },
    },
    {
        id: 'physician-profile',
        type: 'Physician',
        name: 'Physician Profile',
        description: 'Doctor/Medical professional structured data profile.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            {
                name: '@type',
                type: 'string',
                required: true,
                description: 'Schema type',
                example: 'Physician',
            },
            { name: 'name', type: 'string', required: true, description: 'Doctor full name' },
            { name: 'jobTitle', type: 'string', required: true, description: 'Professional title' },
            {
                name: 'description',
                type: 'string',
                required: true,
                description: 'Professional bio',
            },
            { name: 'image', type: 'url', required: false, description: 'Profile photo URL' },
            {
                name: 'medicalSpecialty',
                type: 'array',
                required: true,
                description: 'Medical specialties',
            },
            {
                name: 'memberOf',
                type: 'array',
                required: false,
                description: 'Professional organizations',
            },
            {
                name: 'alumniOf',
                type: 'array',
                required: false,
                description: 'Educational institutions',
            },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'Physician',
            '@id': '{{siteUrl}}/zespol/{{slug}}/#physician',
            name: '{{doctorName}}',
            jobTitle: '{{jobTitle}}',
            description: '{{bio}}',
            image: '{{imageUrl}}',
            url: '{{siteUrl}}/zespol/{{slug}}',
            medicalSpecialty: [{ '@type': 'MedicalSpecialty', name: '{{specialty1}}' }],
            memberOf: [
                { '@type': 'Organization', name: 'ISAPS', url: 'https://www.isaps.org' },
                { '@type': 'Organization', name: 'IPRAS', url: 'https://www.ipras.org' },
            ],
            worksFor: {
                '@type': 'MedicalClinic',
                '@id': '{{siteUrl}}/#medicalclinic',
            },
        },
        medicalGuidelines: [
            'Include NPI number if available',
            'List board certifications',
            'Reference professional medical societies',
        ],
    },
    {
        id: 'medical-procedure',
        type: 'MedicalProcedure',
        name: 'Medical Procedure',
        description: 'Structured data for medical/aesthetic procedures with pricing.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: '@type', type: 'string', required: true, description: 'Schema type' },
            { name: 'name', type: 'string', required: true, description: 'Procedure name' },
            {
                name: 'description',
                type: 'string',
                required: true,
                description: 'Procedure description',
            },
            { name: 'image', type: 'url', required: false, description: 'Procedure image' },
            { name: 'offers', type: 'object', required: false, description: 'Pricing offers' },
            {
                name: 'performer',
                type: 'object',
                required: false,
                description: 'Performing physician',
            },
            {
                name: 'preparation',
                type: 'array',
                required: false,
                description: 'Preparation steps',
            },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'MedicalProcedure',
            '@id': '{{siteUrl}}/zabiegi/{{slug}}/#procedure',
            name: '{{procedureName}}',
            description: '{{description}}',
            image: '{{imageUrl}}',
            url: '{{siteUrl}}/zabiegi/{{slug}}',
            procedureType: '{{procedureType}}',
            preparation: {
                '@type': 'HowTo',
                name: 'Preparation for {{procedureName}}',
                step: [],
            },
            followup: {
                '@type': 'MedicalTherapy',
                name: 'Post-procedure care',
            },
            offers: {
                '@type': 'Offer',
                price: '{{price}}',
                priceCurrency: 'PLN',
                availability: 'https://schema.org/InStock',
            },
            performer: {
                '@type': 'Physician',
                '@id': '{{siteUrl}}/zespol/{{doctorSlug}}/#physician',
            },
            medicalSpecialty: {
                '@type': 'MedicalSpecialty',
                name: 'Plastic Surgery',
            },
        },
        medicalGuidelines: [
            'Must include qualified medical disclaimer',
            'Price should include currency',
            'Reference performing physician',
        ],
    },
    {
        id: 'faq-page',
        type: 'FAQPage',
        name: 'FAQ Page',
        description: 'FAQ schema with speakable properties for voice search.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: '@type', type: 'string', required: true, description: 'Schema type' },
            { name: 'mainEntity', type: 'array', required: true, description: 'FAQ items' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            '@id': '{{siteUrl}}/{{pagePath}}/#faq',
            mainEntity: [
                {
                    '@type': 'Question',
                    name: '{{question1}}',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: '{{answer1}}',
                    },
                    speakable: {
                        '@type': 'SpeakableSpecification',
                        cssSelector: ['.faq-question-1', '.faq-answer-1'],
                    },
                },
            ],
        },
    },
    {
        id: 'breadcrumb-list',
        type: 'BreadcrumbList',
        name: 'Breadcrumb Navigation',
        description: 'BreadcrumbList schema for navigation path.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: '@type', type: 'string', required: true, description: 'Schema type' },
            {
                name: 'itemListElement',
                type: 'array',
                required: true,
                description: 'Breadcrumb items',
            },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            '@id': '{{siteUrl}}{{pagePath}}/#breadcrumbs',
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Home',
                    item: '{{siteUrl}}',
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: '{{parentName}}',
                    item: '{{siteUrl}}{{parentPath}}',
                },
                {
                    '@type': 'ListItem',
                    position: 3,
                    name: '{{currentName}}',
                    item: '{{siteUrl}}{{currentPath}}',
                },
            ],
        },
    },
    {
        id: 'news-article',
        type: 'NewsArticle',
        name: 'News Article',
        description: 'News article with author, date, and medical review.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: '@type', type: 'string', required: true, description: 'Schema type' },
            { name: 'headline', type: 'string', required: true, description: 'Article headline' },
            { name: 'author', type: 'object', required: true, description: 'Article author' },
            {
                name: 'datePublished',
                type: 'datetime',
                required: true,
                description: 'Publication date',
            },
            { name: 'image', type: 'url', required: true, description: 'Featured image' },
            {
                name: 'medicallyReviewedBy',
                type: 'object',
                required: false,
                description: 'Medical reviewer',
            },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            '@id': '{{siteUrl}}/aktualnosci/{{slug}}/#article',
            headline: '{{title}}',
            description: '{{excerpt}}',
            image: '{{imageUrl}}',
            datePublished: '{{publishedAt}}',
            dateModified: '{{updatedAt}}',
            author: {
                '@type': 'Person',
                name: '{{authorName}}',
                url: '{{siteUrl}}/zespol/{{authorSlug}}',
            },
            publisher: {
                '@type': 'MedicalClinic',
                '@id': '{{siteUrl}}/#medicalclinic',
            },
            medicallyReviewedBy: {
                '@type': 'Physician',
                '@id': '{{siteUrl}}/zespol/{{reviewerSlug}}/#physician',
            },
            speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['article', '.article-body'],
            },
        },
    },
    // ── Additional templates covering all live emission points ────────────────
    {
        id: 'website-default',
        type: 'WebSite',
        name: 'WebSite',
        description: 'Global site entity with SearchAction potential. Emitted on home page.',
        category: 'local',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Site name' },
            { name: 'url', type: 'url', required: true, description: 'Site root URL' },
            { name: 'potentialAction', type: 'object', required: false, description: 'SearchAction' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': '{{siteUrl}}/#website',
            name: '{{siteName}}',
            url: '{{siteUrl}}',
            inLanguage: '{{locale}}',
            potentialAction: {
                '@type': 'SearchAction',
                target: {
                    '@type': 'EntryPoint',
                    urlTemplate: '{{siteUrl}}/search?q={search_term_string}',
                },
                'query-input': 'required name=search_term_string',
            },
        },
    },
    {
        id: 'organization-default',
        type: 'Organization',
        name: 'Organization',
        description: 'Legal/brand entity. Emitted on home and nasze-centrum pages.',
        category: 'local',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Organization name' },
            { name: 'url', type: 'url', required: true, description: 'Website URL' },
            { name: 'logo', type: 'url', required: false, description: 'Logo URL' },
            { name: 'sameAs', type: 'array', required: false, description: 'Social profile URLs' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': '{{siteUrl}}/#organization',
            name: '{{clinicName}}',
            url: '{{siteUrl}}',
            logo: '{{logoUrl}}',
            description: '{{description}}',
            address: {
                '@type': 'PostalAddress',
                streetAddress: '{{streetAddress}}',
                addressLocality: '{{city}}',
                postalCode: '{{postalCode}}',
                addressCountry: 'PL',
            },
            contactPoint: {
                '@type': 'ContactPoint',
                telephone: '{{phone}}',
                contactType: 'customer service',
                availableLanguage: ['Polish', 'English', 'German'],
            },
            sameAs: ['{{facebook}}', '{{instagram}}'],
        },
    },
    {
        id: 'local-business-default',
        type: 'LocalBusiness',
        name: 'LocalBusiness',
        description: 'Local map pack entity. Emitted on home, contact, and location pages.',
        category: 'local',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Business name' },
            { name: 'telephone', type: 'string', required: true, description: 'Phone number' },
            { name: 'address', type: 'object', required: true, description: 'PostalAddress' },
            { name: 'geo', type: 'object', required: false, description: 'GeoCoordinates' },
            { name: 'openingHoursSpecification', type: 'array', required: false, description: 'Hours' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            '@id': '{{siteUrl}}/#local-business',
            name: '{{clinicName}}',
            image: '{{clinicImageUrl}}',
            telephone: '{{phone}}',
            email: '{{email}}',
            url: '{{siteUrl}}',
            priceRange: '$$$',
            address: {
                '@type': 'PostalAddress',
                streetAddress: '{{streetAddress}}',
                addressLocality: '{{city}}',
                addressRegion: '{{region}}',
                postalCode: '{{postalCode}}',
                addressCountry: 'PL',
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: '{{latitude}}',
                longitude: '{{longitude}}',
            },
            hasMap: '{{googleMapsUrl}}',
            openingHoursSpecification: [
                {
                    '@type': 'OpeningHoursSpecification',
                    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                    opens: '10:00',
                    closes: '17:00',
                },
            ],
        },
    },
    {
        id: 'medical-business-default',
        type: 'MedicalBusiness',
        name: 'MedicalBusiness',
        description: 'MedicalBusiness entity extending LocalBusiness. Emitted on home page.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Business name' },
            { name: 'areaServed', type: 'array', required: false, description: 'Countries served' },
            { name: 'medicalSpecialty', type: 'array', required: false, description: 'Specialties' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'MedicalBusiness',
            '@id': '{{siteUrl}}/#medical-business',
            name: '{{clinicName}}',
            url: '{{siteUrl}}',
            areaServed: [
                { '@type': 'Country', name: 'Poland' },
                { '@type': 'Country', name: 'Germany' },
                { '@type': 'Country', name: 'United Kingdom' },
            ],
            medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine'],
        },
    },
    {
        id: 'image-gallery-default',
        type: 'ImageGallery',
        name: 'ImageGallery',
        description: 'Before/after photo gallery. Emitted on galeria page.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Gallery name' },
            { name: 'description', type: 'string', required: false, description: 'Gallery description' },
            { name: 'image', type: 'array', required: false, description: 'ImageObject array' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'ImageGallery',
            '@id': '{{siteUrl}}/galeria/#gallery',
            name: '{{galleryName}}',
            description: '{{description}}',
            url: '{{siteUrl}}/galeria',
            provider: {
                '@type': 'MedicalClinic',
                '@id': '{{siteUrl}}/#medicalclinic',
            },
            image: [],
        },
    },
    {
        id: 'collection-page-price-list',
        type: 'CollectionPage',
        name: 'CollectionPage (Price List)',
        description: 'Price list collection page with OfferCatalog. Emitted on cennik page.',
        category: 'ecommerce',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Page title' },
            { name: 'description', type: 'string', required: false, description: 'Page description' },
            { name: 'mainEntity', type: 'object', required: false, description: 'OfferCatalog' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            '@id': '{{siteUrl}}/{{locale}}/cennik#price-list',
            name: '{{pageTitle}}',
            description: '{{description}}',
            url: '{{siteUrl}}/{{locale}}/cennik',
            inLanguage: '{{locale}}',
            isPartOf: {
                '@type': 'WebSite',
                '@id': '{{siteUrl}}/#website',
            },
            about: {
                '@type': 'LocalBusiness',
                '@id': '{{siteUrl}}/#local-business',
            },
            mainEntity: {
                '@type': 'OfferCatalog',
                name: '{{pageTitle}}',
                provider: {
                    '@type': 'MedicalClinic',
                    '@id': '{{siteUrl}}/#medicalclinic',
                },
                inLanguage: '{{locale}}',
            },
        },
    },
    {
        id: 'review-testimonial',
        type: 'Review',
        name: 'Review (Patient Testimonial)',
        description: 'Patient review schema. Emitted on staff/[slug]/[location] pages.',
        category: 'social',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'author', type: 'object', required: true, description: 'Review author' },
            { name: 'reviewBody', type: 'string', required: true, description: 'Review text' },
            { name: 'reviewRating', type: 'object', required: true, description: 'Rating' },
            { name: 'itemReviewed', type: 'object', required: true, description: 'Reviewed entity' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'Review',
            author: {
                '@type': 'Person',
                name: '{{patientName}}',
            },
            reviewBody: '{{reviewText}}',
            reviewRating: {
                '@type': 'Rating',
                ratingValue: '{{ratingValue}}',
                bestRating: '5',
                worstRating: '1',
            },
            datePublished: '{{datePublished}}',
            itemReviewed: {
                '@type': 'Physician',
                '@id': '{{siteUrl}}/zespol/{{doctorSlug}}/#physician',
            },
        },
    },
    {
        id: 'news-article-location',
        type: 'NewsArticle',
        name: 'NewsArticle (Location-Aware)',
        description: 'Location-intersection blog article. Emitted on blog/[slug]/[location] pages.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'headline', type: 'string', required: true, description: 'Article headline' },
            { name: 'author', type: 'object', required: true, description: 'Article author' },
            { name: 'datePublished', type: 'datetime', required: true, description: 'Publication date' },
            { name: 'locationCreated', type: 'object', required: false, description: 'Origin location' },
            { name: 'speakable', type: 'object', required: false, description: 'Speakable spec' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            '@id': '{{siteUrl}}/aktualnosci/{{slug}}/{{locationSlug}}/#article',
            headline: '{{title}}',
            description: '{{excerpt}}',
            image: '{{imageUrl}}',
            datePublished: '{{publishedAt}}',
            dateModified: '{{updatedAt}}',
            author: {
                '@type': 'Organization',
                name: 'Art Medical Center Medical Team',
                url: '{{siteUrl}}',
            },
            publisher: {
                '@type': 'MedicalClinic',
                '@id': '{{siteUrl}}/#medicalclinic',
            },
            locationCreated: {
                '@type': 'Place',
                name: '{{locationName}}',
                address: {
                    '@type': 'PostalAddress',
                    addressLocality: '{{locationCity}}',
                    addressCountry: '{{locationCountry}}',
                },
            },
            speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['.article-intro', '.location-cta'],
            },
        },
    },
    {
        id: 'medical-procedure-location',
        type: 'MedicalProcedure',
        name: 'MedicalProcedure (Location-Aware)',
        description: 'Location-intersection procedure page. Emitted on zabiegi/[slug]/[location] and locations/[slug]/[doctorProcedure] pages.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Procedure name' },
            { name: 'description', type: 'string', required: false, description: 'Description' },
            { name: 'areaServed', type: 'object', required: false, description: 'Location served' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'MedicalProcedure',
            '@id': '{{siteUrl}}/zabiegi/{{slug}}/{{locationSlug}}/#procedure',
            name: '{{procedureName}}',
            description: '{{description}}',
            url: '{{siteUrl}}/zabiegi/{{slug}}/{{locationSlug}}',
            areaServed: {
                '@type': 'Place',
                name: '{{locationName}}',
                address: {
                    '@type': 'PostalAddress',
                    addressLocality: '{{locationCity}}',
                    addressCountry: '{{locationCountry}}',
                },
            },
            performer: {
                '@type': 'Physician',
                '@id': '{{siteUrl}}/zespol/{{doctorSlug}}/#physician',
            },
            offers: {
                '@type': 'Offer',
                price: '{{price}}',
                priceCurrency: 'PLN',
                availability: 'https://schema.org/InStock',
            },
        },
        medicalGuidelines: [
            'Must include qualified medical disclaimer',
            'Reference performing physician',
        ],
    },
    {
        id: 'medical-webpage-default',
        type: 'MedicalWebPage',
        name: 'MedicalWebPage',
        description: 'Medical content page targeting a specific audience. Emitted on country-market pages.',
        category: 'medical',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Page name' },
            { name: 'audience', type: 'object', required: false, description: 'MedicalAudience' },
            { name: 'areaServed', type: 'object', required: false, description: 'Country served' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'MedicalWebPage',
            '@id': '{{pageUrl}}#webpage',
            name: '{{pageName}}',
            url: '{{pageUrl}}',
            inLanguage: '{{languageTag}}',
            audience: {
                '@type': 'MedicalAudience',
                audienceType: '{{audienceType}}',
            },
            areaServed: {
                '@type': 'Country',
                name: '{{countryName}}',
            },
            about: {
                '@type': 'MedicalClinic',
                '@id': '{{siteUrl}}/#medicalclinic',
            },
        },
    },
    {
        id: 'software-application-admin',
        type: 'SoftwareApplication',
        name: 'SoftwareApplication (Admin)',
        description: 'Admin dashboard application entity. Emitted in admin layout.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Application name' },
            { name: 'applicationCategory', type: 'string', required: false, description: 'Category' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            '@id': '{{siteUrl}}/#admin-dashboard',
            name: 'AMC Admin Dashboard',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            isAccessibleForFree: false,
            publisher: {
                '@type': 'Organization',
                name: 'Art Medical Center AMC',
                url: '{{siteUrl}}',
            },
        },
    },
    {
        id: 'webpage-default',
        type: 'WebPage',
        name: 'WebPage',
        description: 'Generic web page entity. Used in admin layout and country-market pages.',
        category: 'content',
        properties: [
            { name: '@context', type: 'string', required: true, description: 'Schema.org context' },
            { name: 'name', type: 'string', required: true, description: 'Page name' },
            { name: 'description', type: 'string', required: false, description: 'Description' },
            { name: 'isPartOf', type: 'object', required: false, description: 'Parent WebSite @id ref' },
        ],
        templateJson: {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            '@id': '{{pageUrl}}#webpage',
            name: '{{pageName}}',
            description: '{{pageDescription}}',
            url: '{{pageUrl}}',
            inLanguage: '{{locale}}',
            isPartOf: {
                '@id': '{{siteUrl}}/#website',
            },
        },
    },
];

// ============================================================================
// Page → Schema Map
//
// Maps every page key used in the SEO Command Center registry to the schema
// types that are authoritative for that page. Consumers use this to avoid
// creating duplicate schemas and to seed the Command Center with the correct
// template set when a page is first configured.
//
// Conventions:
//   - pageKey mirrors the URL segment after the locale prefix (e.g. "home" → /)
//   - Dynamic segments use the placeholder pattern, e.g. "zabiegi/[slug]"
//   - "all" means the schema appears on every page (global emitters)
// ============================================================================

export const PAGE_SCHEMA_MAP: Record<string, SchemaType[]> = {
    home: ['MedicalClinic', 'WebSite', 'Organization', 'LocalBusiness', 'MedicalBusiness', 'Physician'],
    kontakt: ['MedicalClinic', 'LocalBusiness'],
    zespol: ['MedicalClinic', 'Physician'],
    zabiegi: ['MedicalProcedure', 'FAQPage'],
    'zabiegi/[slug]': ['MedicalProcedure', 'BreadcrumbList', 'FAQPage'],
    'zabiegi/[slug]/[location]': ['MedicalProcedure', 'LocalBusiness', 'FAQPage', 'BreadcrumbList'],
    galeria: ['ImageGallery'],
    cennik: ['CollectionPage'],
    'nasze-centrum': ['MedicalClinic', 'Organization'],
    'dla-pacjentow': ['FAQPage', 'BreadcrumbList'],
    'aktualnosci/[slug]': ['NewsArticle', 'BreadcrumbList'],
    'aktualnosci/[slug]/[location]': ['NewsArticle', 'LocalBusiness', 'BreadcrumbList'],
    'staff/[slug]/[location]': ['Physician', 'MedicalClinic', 'LocalBusiness', 'BreadcrumbList', 'Review'],
    'locations/[slug]/[doctorProcedure]': ['MedicalProcedure', 'LocalBusiness', 'FAQPage', 'BreadcrumbList'],
    'international-plastic-surgery-poland': ['MedicalClinic', 'FAQPage'],
    'plastic-surgery-uk-patients': ['MedicalClinic', 'FAQPage'],
    'plastic-surgery-germany-patients': ['MedicalClinic', 'FAQPage'],
    'plastic-surgery-usa-patients': ['MedicalClinic', 'FAQPage'],
    admin: ['WebSite', 'SoftwareApplication', 'WebPage'],
    'country-markets/[slug]': ['BreadcrumbList', 'MedicalWebPage'],
};

// ============================================================================
// Schema Registry Service
// ============================================================================

export class SchemaRegistry {
    private templates: Map<string, SchemaTemplate> = new Map();

    constructor() {
        this.loadTemplates();
    }

    private loadTemplates(): void {
        SCHEMA_TEMPLATES.forEach((template) => {
            this.templates.set(template.id, template);
        });
    }

    // -------------------------------------------------------------------------
    // Template Operations
    // -------------------------------------------------------------------------

    getAllTemplates(): SchemaTemplate[] {
        return Array.from(this.templates.values());
    }

    getTemplateById(id: string): SchemaTemplate | undefined {
        return this.templates.get(id);
    }

    getTemplatesByCategory(category: SchemaTemplate['category']): SchemaTemplate[] {
        return this.getAllTemplates().filter((t) => t.category === category);
    }

    getTemplatesByType(type: SchemaType): SchemaTemplate[] {
        return this.getAllTemplates().filter((t) => t.type === type);
    }

    getTemplatesByPage(pageKey: string): SchemaTemplate[] {
        const types = PAGE_SCHEMA_MAP[pageKey];
        if (!types || types.length === 0) return [];
        const typeSet = new Set<SchemaType>(types);
        return this.getAllTemplates().filter((t) => typeSet.has(t.type));
    }

    async hasSchemaForPage(
        pageKey: string,
        locale: SupportedLocale,
        schemaType: SchemaType
    ): Promise<boolean> {
        const existing = await this.getSchemasByPage(pageKey, locale);
        return existing.some((s) => s.schemaType === schemaType);
    }

    // -------------------------------------------------------------------------
    // Schema CRUD Operations
    // -------------------------------------------------------------------------

    async getSchemaById(id: string): Promise<JsonLdSchemaEntry | null> {
        try {
            const numericId = this.parseSchemaId(id);
            if (numericId === null) {
                return null;
            }

            const result = await db.query.jsonLdSchemas.findFirst({
                where: eq(jsonLdSchemas.id, numericId),
            });
            return result ? this.mapDbSchemaToEntry(result) : null;
        } catch (e) {
            log.error('Failed to get schema by id', { id, error: e });
            return null;
        }
    }

    async getSchemasByPage(pageKey: string, locale: SupportedLocale): Promise<JsonLdSchemaEntry[]> {
        try {
            const results = await db.query.jsonLdSchemas.findMany({
                where: and(eq(jsonLdSchemas.pageKey, pageKey), eq(jsonLdSchemas.locale, locale)),
                orderBy: [asc(jsonLdSchemas.priority), desc(jsonLdSchemas.createdAt)],
            });
            return results.map((r) => this.mapDbSchemaToEntry(r));
        } catch (e) {
            log.error('Failed to get schemas by page', { pageKey, locale, error: e });
            return [];
        }
    }

    async getActiveSchemasByPage(
        pageKey: string,
        locale: SupportedLocale
    ): Promise<JsonLdSchemaEntry[]> {
        const schemas = await this.getSchemasByPage(pageKey, locale);
        return schemas.filter((s) => s.isActive);
    }

    async createSchema(
        data: Omit<JsonLdSchemaEntry, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<JsonLdSchemaEntry | null> {
        try {
            const now = new Date().toISOString();
            const [result] = await db
                .insert(jsonLdSchemas)
                .values({
                    pageKey: data.pageKey,
                    locale: data.locale,
                    schemaType: data.schemaType,
                    name: data.name,
                    jsonLd: data.jsonLd,
                    rawJson: data.rawJson,
                    isActive: data.isActive,
                    priority: data.priority,
                    autoGenerate: data.autoGenerate,
                    aiGenerated: data.aiGenerated,
                    validated: data.validated,
                    validationErrors: data.validationErrors,
                    parentSchemaId: this.parseSchemaId(data.parentSchemaId),
                    createdAt: now,
                    updatedAt: now,
                } as unknown as typeof jsonLdSchemas.$inferInsert)
                .returning();

            return result ? this.mapDbSchemaToEntry(result) : null;
        } catch (e) {
            log.error('Failed to create schema', { data, error: e });
            return null;
        }
    }

    async updateSchema(
        id: string,
        data: Partial<JsonLdSchemaEntry>
    ): Promise<JsonLdSchemaEntry | null> {
        try {
            const numericId = this.parseSchemaId(id);
            if (numericId === null) {
                return null;
            }

            const { id: _unused, ...updatePayload } = data;
            const normalizedPayload = {
                ...updatePayload,
                ...(updatePayload.parentSchemaId !== undefined
                    ? { parentSchemaId: this.parseSchemaId(updatePayload.parentSchemaId) }
                    : {}),
            };

            const [result] = await db
                .update(jsonLdSchemas)
                .set({
                    ...normalizedPayload,
                    updatedAt: new Date(),
                } as unknown as typeof jsonLdSchemas.$inferInsert)
                .where(eq(jsonLdSchemas.id, numericId))
                .returning();

            return result ? this.mapDbSchemaToEntry(result) : null;
        } catch (e) {
            log.error('Failed to update schema', { id, data, error: e });
            return null;
        }
    }

    async deleteSchema(id: string): Promise<boolean> {
        try {
            const numericId = this.parseSchemaId(id);
            if (numericId === null) {
                return false;
            }

            await db.delete(jsonLdSchemas).where(eq(jsonLdSchemas.id, numericId));
            return true;
        } catch (e) {
            log.error('Failed to delete schema', { id, error: e });
            return false;
        }
    }

    async duplicateSchema(
        id: string,
        newPageKey?: string,
        newLocale?: SupportedLocale
    ): Promise<JsonLdSchemaEntry | null> {
        const original = await this.getSchemaById(id);
        if (!original) return null;

        return this.createSchema({
            ...original,
            name: `${original.name} (Copy)`,
            pageKey: newPageKey ?? original.pageKey,
            locale: newLocale ?? original.locale,
            isActive: false,
            aiGenerated: false,
        });
    }

    // -------------------------------------------------------------------------
    // Validation
    // -------------------------------------------------------------------------

    validateSchemaJson(rawJson: string): SeoValidationResult {
        const errors: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'critical' | 'error';
        }> = [];
        const warnings: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'warning' | 'info';
        }> = [];
        let parsed: unknown = null;

        // Basic JSON parsing
        try {
            parsed = JSON.parse(rawJson);
        } catch (e) {
            errors.push({
                field: 'json',
                code: 'invalid_json',
                message: e instanceof Error ? e.message : 'Invalid JSON syntax',
                severity: 'critical',
            });
            return { valid: false, score: 0, errors, warnings, suggestions: [] };
        }

        // Schema.org structure validation
        if (typeof parsed !== 'object' || parsed === null) {
            errors.push({
                field: 'root',
                code: 'not_object',
                message: 'Schema must be a JSON object',
                severity: 'critical',
            });
            return { valid: false, score: 0, errors, warnings, suggestions: [] };
        }

        const obj = parsed as Record<string, unknown>;

        // Required fields
        if (!obj['@context']) {
            errors.push({
                field: '@context',
                code: 'missing_context',
                message: 'Missing @context - must be "https://schema.org"',
                severity: 'error',
            });
        } else if (obj['@context'] !== 'https://schema.org') {
            warnings.push({
                field: '@context',
                code: 'nonstandard_context',
                message: '@context should be "https://schema.org" for standard compliance',
                severity: 'warning',
            });
        }

        if (!obj['@type']) {
            errors.push({
                field: '@type',
                code: 'missing_type',
                message: 'Missing @type - required for schema identification',
                severity: 'error',
            });
        }

        // Schema-specific validations
        const schemaType = obj['@type'] as string;
        if (schemaType === 'MedicalProcedure') {
            this.validateMedicalProcedure(obj, errors, warnings);
        } else if (schemaType === 'Physician') {
            this.validatePhysician(obj, errors, warnings);
        } else if (schemaType === 'MedicalClinic') {
            this.validateMedicalClinic(obj, errors, warnings);
        }

        // Calculate score
        const score = this.calculateValidationScore(errors, warnings);
        const valid = !errors.some((e) => e.severity === 'critical');

        return {
            valid,
            score,
            errors,
            warnings,
            suggestions: this.generateSuggestions(obj, errors, warnings),
        };
    }

    private validateMedicalProcedure(
        obj: Record<string, unknown>,
        errors: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'critical' | 'error';
        }>,
        warnings: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'warning' | 'info';
        }>
    ): void {
        if (!obj.name) {
            errors.push({
                field: 'name',
                code: 'missing_name',
                message: 'MedicalProcedure requires a name',
                severity: 'error',
            });
        }
        if (!obj.description) {
            warnings.push({
                field: 'description',
                code: 'missing_description',
                message: 'MedicalProcedure should have a description',
                severity: 'warning',
            });
        }
    }

    private validatePhysician(
        obj: Record<string, unknown>,
        errors: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'critical' | 'error';
        }>,
        warnings: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'warning' | 'info';
        }>
    ): void {
        if (!obj.name) {
            errors.push({
                field: 'name',
                code: 'missing_name',
                message: 'Physician requires a name',
                severity: 'error',
            });
        }
        if (!obj.medicalSpecialty) {
            warnings.push({
                field: 'medicalSpecialty',
                code: 'missing_specialty',
                message: 'Physician should have medicalSpecialty',
                severity: 'warning',
            });
        }
    }

    private validateMedicalClinic(
        obj: Record<string, unknown>,
        errors: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'critical' | 'error';
        }>,
        warnings: Array<{
            field: string;
            code: string;
            message: string;
            severity: 'warning' | 'info';
        }>
    ): void {
        if (!obj.name) {
            errors.push({
                field: 'name',
                code: 'missing_name',
                message: 'MedicalClinic requires a name',
                severity: 'error',
            });
        }
        if (!obj.address) {
            warnings.push({
                field: 'address',
                code: 'missing_address',
                message: 'MedicalClinic should have an address',
                severity: 'warning',
            });
        }
    }

    private calculateValidationScore(
        errors: Array<{ severity: string }>,
        warnings: Array<{ severity: string }>
    ): number {
        let score = 100;
        errors.forEach((e) => {
            score -= e.severity === 'critical' ? 30 : 15;
        });
        warnings.forEach(() => {
            score -= 5;
        });
        return Math.max(0, Math.min(100, score));
    }

    private generateSuggestions(
        obj: Record<string, unknown>,
        errors: Array<{ field: string }>,
        warnings: Array<{ field: string }>
    ): Array<{
        field: string;
        suggestion: string;
        impact: 'high' | 'medium' | 'low';
        autoFixable: boolean;
    }> {
        const suggestions: Array<{
            field: string;
            suggestion: string;
            impact: 'high' | 'medium' | 'low';
            autoFixable: boolean;
        }> = [];

        if (!obj['@id']) {
            suggestions.push({
                field: '@id',
                suggestion: 'Add @id for unique identification and linking between schemas',
                impact: 'high',
                autoFixable: true,
            });
        }

        if (!obj.url && (obj['@type'] === 'MedicalProcedure' || obj['@type'] === 'Physician')) {
            suggestions.push({
                field: 'url',
                suggestion: 'Add url property to link to the entity page',
                impact: 'medium',
                autoFixable: false,
            });
        }

        return suggestions;
    }

    // -------------------------------------------------------------------------
    // Template Rendering
    // -------------------------------------------------------------------------

    renderTemplate(
        templateId: string,
        variables: Record<string, string | number | boolean | undefined>
    ): Record<string, unknown> | null {
        const template = this.getTemplateById(templateId);
        if (!template) return null;

        let jsonString = JSON.stringify(template.templateJson);

        // Replace variables
        Object.entries(variables).forEach(([key, value]) => {
            if (value !== undefined) {
                const placeholder = `{{${key}}}`;
                jsonString = jsonString.replace(
                    new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
                    String(value)
                );
            }
        });

        try {
            return JSON.parse(jsonString);
        } catch {
            return null;
        }
    }

    // -------------------------------------------------------------------------
    // Statistics
    // -------------------------------------------------------------------------

    async getSchemaStats(): Promise<{
        total: number;
        active: number;
        byType: Record<string, number>;
        aiGenerated: number;
        autoGenerated: number;
        needsValidation: number;
    }> {
        try {
            const allSchemas = await db.query.jsonLdSchemas.findMany();

            const stats = {
                total: allSchemas.length,
                active: allSchemas.filter((s) => s.isActive).length,
                byType: {} as Record<string, number>,
                aiGenerated: allSchemas.filter((s) => s.aiGenerated).length,
                autoGenerated: allSchemas.filter((s) => s.autoGenerate).length,
                needsValidation: allSchemas.filter((s) => !s.validated).length,
            };

            allSchemas.forEach((s) => {
                stats.byType[s.schemaType] = (stats.byType[s.schemaType] ?? 0) + 1;
            });

            return stats;
        } catch (e) {
            log.error('Failed to get schema stats', { error: e });
            return {
                total: 0,
                active: 0,
                byType: {},
                aiGenerated: 0,
                autoGenerated: 0,
                needsValidation: 0,
            };
        }
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private parseSchemaId(id: string | number | null | undefined): number | null {
        if (typeof id === 'number') {
            return Number.isInteger(id) ? id : null;
        }

        if (typeof id !== 'string' || id.trim() === '') {
            return null;
        }

        const parsed = Number(id);
        return Number.isInteger(parsed) ? parsed : null;
    }

    private mapDbSchemaToEntry(dbSchema: typeof jsonLdSchemas.$inferSelect): JsonLdSchemaEntry {
        return {
            id: String(dbSchema.id),
            pageKey: dbSchema.pageKey,
            locale: dbSchema.locale as SupportedLocale,
            schemaType: dbSchema.schemaType as SchemaType,
            name: dbSchema.name,
            jsonLd: dbSchema.jsonLd as Record<string, unknown>,
            rawJson: dbSchema.rawJson,
            isActive: Boolean(dbSchema.isActive),
            priority: dbSchema.priority,
            autoGenerate: Boolean(dbSchema.autoGenerate),
            aiGenerated: Boolean(dbSchema.aiGenerated),
            validated: Boolean(dbSchema.validated),
            validationErrors: Array.isArray(dbSchema.validationErrors) ? dbSchema.validationErrors as string[] : undefined,
            parentSchemaId: dbSchema.parentSchemaId ? String(dbSchema.parentSchemaId) : null,
            createdAt: dbSchema.createdAt instanceof Date ? dbSchema.createdAt.toISOString() : String(dbSchema.createdAt),
            updatedAt: dbSchema.updatedAt instanceof Date ? dbSchema.updatedAt.toISOString() : String(dbSchema.updatedAt),
            updatedBy: dbSchema.updatedBy ?? undefined,
        };
    }
}

// Singleton instance
export const schemaRegistry = new SchemaRegistry();
