/** Content Domain — Gallery Validation */

import { z } from 'zod';

export const gallerySectionCreateSchema = z.object({
    section_key: z
        .string()
        .trim()
        .min(1, 'Section key is required')
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid section key format'),
    title: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    order_index: z.coerce.number().int().nonnegative().default(0),
    is_active: z.union([z.boolean(), z.number()]).default(true),
});

export const gallerySectionUpdateSchema = gallerySectionCreateSchema.partial();

export const galleryPhotoCreateSchema = z.object({
    section_key: z.string().trim().min(1),
    alt_text: z.string().trim().optional().nullable(),
    order_index: z.coerce.number().int().nonnegative().default(0),
});

export type GallerySectionCreateInput = z.infer<typeof gallerySectionCreateSchema>;
export type GallerySectionUpdateInput = z.infer<typeof gallerySectionUpdateSchema>;
export type GalleryPhotoCreateInput = z.infer<typeof galleryPhotoCreateSchema>;
