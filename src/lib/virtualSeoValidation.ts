/**
 * Virtual SEO Explorer - Input Validation & Error Handling
 * Comprehensive validation schemas and error utilities
 *
 * AMC 21-System Architecture:
 * - System 1: Secure Action Wrapping
 * - System 8: Security & Compliance
 */

import { z } from 'zod';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

export const VirtualSeoSearchSchema = z.object({
    query: z.string().min(1, 'Search query is required').max(200, 'Search query too long'),
    locale: z.enum(['pl', 'en', 'de']).optional().default('pl'),
    limit: z.number().int().min(1).max(100).optional().default(20),
    offset: z.number().int().min(0).optional().default(0),
    filters: z.object({
        eligibility: z.enum(['eligible', 'thin_content', 'missing_entity', 'robots_blocked', 'canonical_conflict', 'not_published', 'archived']).optional(),
        indexability: z.enum(['index', 'noindex', 'not_found']).optional(),
        hasContent: z.boolean().optional(),
        hasLocation: z.boolean().optional(),
        procedureSlug: z.string().min(1).max(100).optional(),
        locationSlug: z.string().min(1).max(100).optional(),
    }).optional(),
    includeDebug: z.boolean().optional().default(false),
    bypassCache: z.boolean().optional().default(false),
});

export const VirtualSeoResolveSchema = z.object({
    url: z.string().url('Invalid URL format').min(1, 'URL is required'),
    includeDebug: z.boolean().optional().default(false),
});

export const BulkCheckSchema = z.object({
    urls: z.array(z.string().url('Invalid URL format')).min(1, 'At least one URL is required').max(50, 'Too many URLs'),
    locale: z.enum(['pl', 'en', 'de']).optional().default('pl'),
});

export const CacheInvalidationSchema = z.object({
    pattern: z.enum(['all', 'url', 'procedure', 'location']).optional().default('all'),
    url: z.string().url('Invalid URL format').optional(),
    procedureSlug: z.string().min(1).max(100).optional(),
    locationSlug: z.string().min(1).max(100).optional(),
    locale: z.enum(['pl', 'en', 'de']).optional(),
});

export const QualityScoringAssessSchema = z.object({
    urls: z.array(z.string().url('Invalid URL format')).optional(),
    batch: z.object({
        locales: z.array(z.enum(['pl', 'en', 'de'])).optional(),
        procedureSlugs: z.array(z.string().min(1).max(100)).optional(),
        locationSlugs: z.array(z.string().min(1).max(100)).optional(),
        sampleSize: z.number().int().min(1).max(10000).optional(),
    }).optional(),
    priority: z.number().int().min(1).max(10).optional().default(5),
}).refine(
    (data) => data.urls || data.batch,
    {
        message: 'Either urls or batch filters must be provided',
        path: ['root'],
    }
);

export const QualityAssessmentsListSchema = z.object({
    minScore: z.number().int().min(0).max(100).optional(),
    maxScore: z.number().int().min(0).max(100).optional(),
    tier: z.enum(['excellent', 'good', 'fair', 'poor', 'critical']).optional(),
    reviewStatus: z.enum(['auto_resolved', 'pending', 'approved', 'rejected']).optional(),
    limit: z.number().int().min(1).max(100).optional().default(20),
    offset: z.number().int().min(0).optional().default(0),
});

// ============================================================================
// ERROR TYPES
// ============================================================================

export class VirtualSeoValidationError extends Error {
    constructor(
        message: string,
        public field?: string,
        public code?: string,
        public details?: Record<string, unknown>
    ) {
        super(message);
        this.name = 'VirtualSeoValidationError';
    }
}

export class VirtualSeoNotFoundError extends Error {
    constructor(message: string, public resource?: string) {
        super(message);
        this.name = 'VirtualSeoNotFoundError';
    }
}

export class VirtualSeoPermissionError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'VirtualSeoPermissionError';
    }
}

export class VirtualSeoRateLimitError extends Error {
    constructor(message: string, public retryAfter?: number) {
        super(message);
        this.name = 'VirtualSeoRateLimitError';
    }
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

export function validateVirtualSeoUrl(url: string): { valid: boolean; error?: string; parsed?: VirtualSeoUrlParts } {
    try {
        // Basic URL validation
        new URL(url);
        
        // Check for virtual SEO URL pattern
        const match = url.match(/^\/([a-z]{2})?\/?zabiegi\/([^/]+)\/([^/]+)(?:\/.*)?$/);
        if (!match) {
            return { valid: false, error: 'URL does not match virtual SEO pattern' };
        }

        const [, locale, procedureSlug, locationSlug] = match;
        
        return {
            valid: true,
            parsed: {
                locale: locale || 'pl',
                procedureSlug,
                locationSlug,
                canonicalPath: url,
            },
        };
    } catch {
        return { valid: false, error: 'Invalid URL format' };
    }
}

export function sanitizeSearchQuery(query: string): string {
    return query
        .trim()
        .replace(/[<>]/g, '') // Remove potential HTML tags
        .replace(/['"]/g, '') // Remove quotes
        .substring(0, 200); // Limit length
}

export function validateLocale(locale: string): boolean {
    return ['pl', 'en', 'de'].includes(locale);
}

export function validatePagination(limit: number, offset: number): { valid: boolean; error?: string } {
    if (limit < 1 || limit > 100) {
        return { valid: false, error: 'Limit must be between 1 and 100' };
    }
    if (offset < 0) {
        return { valid: false, error: 'Offset must be non-negative' };
    }
    return { valid: true };
}

// ============================================================================
// ERROR RESPONSE UTILITIES
// ============================================================================

export function createValidationError(field: string, message: string, code?: string): VirtualSeoValidationError {
    return new VirtualSeoValidationError(message, field, code);
}

export function createNotFoundError(resource: string, identifier?: string): VirtualSeoNotFoundError {
    const message = identifier ? `${resource} not found: ${identifier}` : `${resource} not found`;
    return new VirtualSeoNotFoundError(message, resource);
}

export function createPermissionError(action: string): VirtualSeoPermissionError {
    return new VirtualSeoPermissionError(`Permission denied for action: ${action}`);
}

export function createRateLimitError(retryAfter?: number): VirtualSeoRateLimitError {
    const message = retryAfter 
        ? `Rate limit exceeded. Retry after ${retryAfter} seconds.`
        : 'Rate limit exceeded. Please try again later.';
    return new VirtualSeoRateLimitError(message, retryAfter);
}

// ============================================================================
// API ERROR RESPONSE FORMATTERS
// ============================================================================

export function formatValidationError(error: VirtualSeoValidationError): {
    success: false;
    error: string;
    code: string;
    field?: string;
    details?: Record<string, unknown>;
} {
    return {
        success: false,
        error: error.message,
        code: error.code || 'VALIDATION_ERROR',
        field: error.field,
        details: error.details,
    };
}

export function formatNotFoundError(error: VirtualSeoNotFoundError): {
    success: false;
    error: string;
    code: string;
    resource?: string;
} {
    return {
        success: false,
        error: error.message,
        code: 'NOT_FOUND',
        resource: error.resource,
    };
}

export function formatPermissionError(error: VirtualSeoPermissionError): {
    success: false;
    error: string;
    code: string;
} {
    return {
        success: false,
        error: error.message,
        code: 'PERMISSION_DENIED',
    };
}

export function formatRateLimitError(error: VirtualSeoRateLimitError): {
    success: false;
    error: string;
    code: string;
    retryAfter?: number;
} {
    return {
        success: false,
        error: error.message,
        code: 'RATE_LIMITED',
        retryAfter: error.retryAfter,
    };
}

// ============================================================================
// MIDDLEWARE HELPERS
// ============================================================================

export async function validateAndParse<T>(schema: z.ZodSchema<T>, data: unknown): Promise<T> {
    try {
        return await schema.parseAsync(data);
    } catch (error) {
        if (error instanceof z.ZodError) {
            const firstError = error.issues[0];
            throw createValidationError(
                firstError.path.join('.'),
                firstError.message,
                'SCHEMA_VALIDATION_ERROR'
            );
        }
        throw createValidationError('unknown', 'Validation failed', 'UNKNOWN_VALIDATION_ERROR');
    }
}

export function sanitizeQueryParams(params: URLSearchParams): Record<string, string | number | boolean> {
    const sanitized: Record<string, string | number | boolean> = {};
    
    for (const [key, value] of params.entries()) {
        // Skip empty values
        if (!value) continue;
        
        // Try to parse as number or boolean
        if (/^\d+$/.test(value)) {
            sanitized[key] = parseInt(value, 10);
        } else if (value === 'true') {
            sanitized[key] = true;
        } else if (value === 'false') {
            sanitized[key] = false;
        } else {
            sanitized[key] = value;
        }
    }
    
    return sanitized;
}

// ============================================================================
// TYPES
// ============================================================================

export interface VirtualSeoUrlParts {
    locale: string;
    procedureSlug: string;
    locationSlug: string;
    canonicalPath: string;
}

export type VirtualSeoSearchParams = z.infer<typeof VirtualSeoSearchSchema>;
export type VirtualSeoResolveParams = z.infer<typeof VirtualSeoResolveSchema>;
export type BulkCheckParams = z.infer<typeof BulkCheckSchema>;
export type CacheInvalidationParams = z.infer<typeof CacheInvalidationSchema>;
export type QualityScoringAssessParams = z.infer<typeof QualityScoringAssessSchema>;
export type QualityAssessmentsListParams = z.infer<typeof QualityAssessmentsListSchema>;
