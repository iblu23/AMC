import { getLocale } from 'next-intl/server';
import { headers } from 'next/headers';
import TestimonialsClient from './TestimonialsClient';

type ApiTestimonial = {
    id: number;
    author: string;
    content: string;
    rating: number;
    procedure_name?: string;
    doctor_name?: string;
    review_date?: string | null;
    created_at: string;
};

type TestimonialsPayload = {
    success?: boolean;
    data?: {
        testimonials?: ApiTestimonial[];
        totalReviewCount?: number | null;
    };
};

async function resolveBaseUrl(): Promise<string> {
    const requestHeaders = await headers();
    const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
    const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';

    if (!host) {
        return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    }

    return `${protocol}://${host}`;
}

async function getInitialTestimonials(): Promise<{
    testimonials: ApiTestimonial[];
    totalReviewCount: number | null;
}> {
    try {
        const locale = await getLocale();
        const langParam = locale && locale !== 'pl' ? `&lang=${locale}` : '';
        const baseUrl = await resolveBaseUrl();
        const response = await fetch(`${baseUrl}/api/testimonials?limit=30${langParam}`, {
            next: { revalidate: 300, tags: ['testimonials-public'] },
        });

        if (!response.ok) {
            return { testimonials: [], totalReviewCount: null };
        }

        const payload = (await response.json()) as TestimonialsPayload;
        if (!payload.success || !payload.data) {
            return { testimonials: [], totalReviewCount: null };
        }

        return {
            testimonials: Array.isArray(payload.data.testimonials)
                ? payload.data.testimonials
                : [],
            totalReviewCount:
                typeof payload.data.totalReviewCount === 'number'
                    ? payload.data.totalReviewCount
                    : null,
        };
    } catch {
        return { testimonials: [], totalReviewCount: null };
    }
}

export default async function Testimonials() {
    const { testimonials, totalReviewCount } = await getInitialTestimonials();

    return (
        <TestimonialsClient
            initialTestimonials={testimonials}
            initialTotalReviewCount={totalReviewCount}
        />
    );
}
