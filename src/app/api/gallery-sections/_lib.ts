import { gallerySectionPhotos, gallerySections } from '@/db/schema';

export type GallerySectionRow = typeof gallerySections.$inferSelect;
export type GalleryPhotoRow = typeof gallerySectionPhotos.$inferSelect;

export function toGallerySectionApiRow(row: GallerySectionRow) {
    return {
        id: row.id,
        section_key: row.sectionKey,
        title: row.title,
        description: row.description,
        order_index: row.orderIndex,
        is_active: row.isActive,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}

export function toGalleryPhotoApiRow(row: GalleryPhotoRow) {
    return {
        id: row.id,
        section_key: row.sectionKey,
        filename: row.filename ?? row.originalName ?? null,
        original_name: row.originalName,
        url: row.url,
        thumbnail_url: row.thumbnailUrl,
        alt_text: row.altText,
        order_index: row.orderIndex,
        original_url: row.originalUrl,
        webp_url: row.webpUrl,
        avif_url: row.avifUrl,
        storage_folder: row.storageFolder,
        size: row.size,
        mime_type: row.mimeType,
        width: row.width,
        height: row.height,
        created_at: row.createdAt,
    };
}
