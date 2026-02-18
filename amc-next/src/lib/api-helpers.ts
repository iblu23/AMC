import { NextResponse } from 'next/server';
import { AuthError } from './auth';

export function successResponse<T>(data: T, status = 200) {
    return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(error: string, status = 500) {
    return NextResponse.json({ success: false, error }, { status });
}

export function paginatedResponse<T>(
    data: T[],
    pagination: { page: number; limit: number; total: number }
) {
    return NextResponse.json({
        success: true,
        data,
        pagination: {
            ...pagination,
            totalPages: Math.ceil(pagination.total / pagination.limit),
        },
    });
}

export function handleApiError(error: unknown) {
    console.error('API Error:', error);

    if (error instanceof AuthError) {
        return errorResponse(error.message, error.status);
    }

    if (error instanceof Error) {
        return errorResponse(
            process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
            500
        );
    }

    return errorResponse('Internal server error', 500);
}

export function generateSlug(text: string): string {
    return text
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}
