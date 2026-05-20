import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { createLocalSeoLandingPage } from '@/server/services/localSeoWizardService';
import { z } from 'zod';

const createLandingPageSchema = z.object({
    locationId: z.number().int().positive(),
    staffId: z.number().int().positive(),
    procedureId: z.number().int().positive(),
    pageSlug: z.string().min(1).max(100),
    schemaConfig: z.object({
        localBusiness: z.object({
            name: z.string(),
            description: z.string(),
            telephone: z.string(),
            email: z.string(),
            streetAddress: z.string(),
            addressLocality: z.string(),
            addressRegion: z.string(),
            postalCode: z.string(),
            addressCountry: z.string(),
            latitude: z.number(),
            longitude: z.number(),
            openingHours: z.array(
                z.object({
                    dayOfWeek: z.array(z.string()),
                    opens: z.string(),
                    closes: z.string(),
                })
            ),
            priceRange: z.string(),
        }),
        organization: z.object({
            name: z.string(),
            url: z.string(),
            logo: z.string(),
            sameAs: z.array(z.string()),
        }),
        website: z.object({
            name: z.string(),
            url: z.string(),
            searchUrl: z.string(),
        }),
        service: z.object({
            name: z.string(),
            description: z.string(),
            provider: z.string(),
            areaServed: z.string(),
            serviceType: z.string(),
        }),
        entityIds: z.object({
            business: z.string(),
            organization: z.string(),
            website: z.string(),
            service: z.string(),
            physician: z.string(),
            procedure: z.string(),
            faq: z.string(),
            breadcrumb: z.string(),
        }),
        faq: z.object({
            enabled: z.boolean(),
            items: z.array(
                z.object({
                    question: z.string(),
                    answer: z.string(),
                })
            ),
        }),
        breadcrumb: z.object({
            enabled: z.boolean(),
            items: z.array(
                z.object({
                    name: z.string(),
                    url: z.string(),
                })
            ),
        }),
        reviews: z.object({
            enabled: z.boolean(),
            ratingValue: z.number(),
            reviewCount: z.number(),
            bestRating: z.number(),
            worstRating: z.number(),
        }),
    }),
    urlConfig: z.object({
        locationSlug: z.string(),
        doctorSlug: z.string(),
        procedureSlug: z.string(),
        autoGenerate: z.boolean(),
    }),
    titleVariant: z.string().optional(),
    descriptionVariant: z.string().optional(),
    h1Override: z.string().optional(),
    focusKeywords: z.string().optional(),
});

export const POST = withErrorHandling(
    async (request: Request) => {
        // Require admin authentication
        const auth = await requireAdminRole(request as NextRequest);
        if (!auth.allowed) return auth.response;
        const user = auth.user;

        // Parse and validate request body
        const body = await request.json();
        const validatedData = createLandingPageSchema.parse(body);

        // Create the landing page
        const result = await createLocalSeoLandingPage({
            locationId: validatedData.locationId,
            staffId: validatedData.staffId,
            procedureId: validatedData.procedureId,
            pageSlug: validatedData.pageSlug,
            schemaConfig: validatedData.schemaConfig,
            urlConfig: validatedData.urlConfig,
            titleVariant: validatedData.titleVariant,
            descriptionVariant: validatedData.descriptionVariant,
            h1Override: validatedData.h1Override,
            focusKeywords: validatedData.focusKeywords,
            createdBy: user.id,
        });

        return NextResponse.json({
            success: true,
            data: {
                id: result.id,
                url: result.url,
                slug: result.pageSlug,
                locationId: result.locationId,
                staffId: result.staffId,
                procedureId: result.procedureId,
            },
        });
    },
    { route: '/api/local-seo/wizard/create' }
);
