import { gallerySectionPhotos, gallerySections } from '@/db/schema';

export type GallerySectionRow = typeof gallerySections.$inferSelect;
export type GalleryPhotoRow = typeof gallerySectionPhotos.$inferSelect;

function pickPreferredGalleryUrl(row: GalleryPhotoRow): string {
    return row.avifUrl || row.webpUrl || row.thumbnailUrl || row.url || row.originalUrl || '';
}

function pickPreferredGalleryThumbnail(row: GalleryPhotoRow): string | null {
    return row.thumbnailUrl || row.webpUrl || row.avifUrl || row.url || row.originalUrl || null;
}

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
    const preferredUrl = pickPreferredGalleryUrl(row);
    const preferredThumbnail = pickPreferredGalleryThumbnail(row);

    return {
        id: row.id,
        section_key: row.sectionKey,
        filename: row.filename ?? row.originalName ?? null,
        original_name: row.originalName,
        url: preferredUrl,
        thumbnail_url: preferredThumbnail,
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
