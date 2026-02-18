import { successResponse } from '@/lib/api-helpers';

const FORM_SCHEMAS: Record<string, Record<string, string>> = {
    staff: {
        name: 'Full name',
        title: 'Professional title',
        specialization: 'Specialization',
        bio: 'Biography',
    },
    procedure: {
        name: 'Procedure name',
        category: 'Category',
        description: 'Description',
        requirements: 'Requirements',
        price_text: 'Price text',
    },
    news: {
        title: 'Title',
        excerpt: 'Excerpt',
        content: 'Content',
    },
    service: {
        name: 'Service name',
        description: 'Description',
        category: 'Category',
    },
};

export async function GET() {
    return successResponse(FORM_SCHEMAS);
}
