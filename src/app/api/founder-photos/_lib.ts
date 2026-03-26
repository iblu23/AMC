import { founderPhotos } from '@/db/schema';

export type FounderPhotoRow = typeof founderPhotos.$inferSelect;

export function toFounderPhotoApiRow(row: FounderPhotoRow) {
    return {
        id: row.id,
        staff_id: row.staffId,
        display_name: row.displayName,
        display_title: row.displayTitle,
        filename: row.filename ?? row.originalName ?? null,
        original_name: row.originalName,
        url: row.url,
        thumbnail_url: row.thumbnailUrl,
        original_url: row.originalUrl,
        webp_url: row.webpUrl,
        avif_url: row.avifUrl,
        storage_folder: row.storageFolder,
        alt_text: row.altText,
        caption: row.caption,
        order_index: row.orderIndex,
        is_featured: row.isFeatured,
        is_active: row.isActive,
        size: row.size,
        mime_type: row.mimeType,
        width: row.width,
        height: row.height,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}
