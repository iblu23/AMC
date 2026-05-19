/**
 * Utility functions for generating SEO-friendly slugs for Local SEO landing pages.
 */

export interface SlugGenerationInput {
    doctorSlug: string;
    procedureSlug: string;
    locationSlug?: string;
}

export interface SlugGenerationOptions {
    separator?: string;
    maxLength?: number;
    includeLocation?: boolean;
}

/**
 * Generates a landing page slug following the pattern: {doctor-slug}-{procedure-slug}
 * Example: artur-slawinski-rhinoplasty
 */
export function generateLandingPageSlug(
    input: SlugGenerationInput,
    options: SlugGenerationOptions = {}
): string {
    const { separator = '-', maxLength = 100 } = options;

    // Combine doctor and procedure slugs
    const parts = [input.doctorSlug, input.procedureSlug].filter(Boolean);
    
    let slug = parts.join(separator);

    // Trim to max length while preserving whole words
    if (slug.length > maxLength) {
        slug = slug.substring(0, maxLength);
        const lastSeparatorIndex = slug.lastIndexOf(separator);
        if (lastSeparatorIndex > 0) {
            slug = slug.substring(0, lastSeparatorIndex);
        }
    }

    return slug;
}

/**
 * Generates the full URL path for a landing page.
 * Pattern: /{locale}/locations/{location-slug}/{doctor-slug}-{procedure-slug}
 */
export function generateLandingPageUrl(
    locationSlug: string,
    pageSlug: string,
    locale: string = 'pl'
): string {
    return `/${locale}/locations/${locationSlug}/${pageSlug}`;
}

/**
 * Validates a generated slug for SEO best practices.
 */
export function validateSlug(slug: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check length (SEO best practice: 50-60 characters optimal)
    if (slug.length < 10) {
        errors.push('Slug is too short (minimum 10 characters recommended)');
    }
    if (slug.length > 100) {
        errors.push('Slug is too long (maximum 100 characters recommended)');
    }

    // Check for valid characters
    if (!/^[a-z0-9-]+$/.test(slug)) {
        errors.push('Slug contains invalid characters (only lowercase letters, numbers, and hyphens allowed)');
    }

    // Check for consecutive hyphens
    if (slug.includes('--')) {
        errors.push('Slug contains consecutive hyphens');
    }

    // Check for leading/trailing hyphens
    if (slug.startsWith('-') || slug.endsWith('-')) {
        errors.push('Slug starts or ends with a hyphen');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Sanitizes a string for use in a URL slug.
 */
export function sanitizeSlugPart(input: string): string {
    return input
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
        .replace(/[^a-z0-9]+/g, '-')   // Replace non-alphanumeric with hyphens
        .replace(/^-+|-+$/g, '')         // Remove leading/trailing hyphens
        .replace(/--+/g, '-');          // Remove consecutive hyphens
}
