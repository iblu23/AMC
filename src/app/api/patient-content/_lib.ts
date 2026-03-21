import { patientContent } from '@/db/schema';

export type PatientContentRow = typeof patientContent.$inferSelect;

export function toPatientContentApiRow(row: PatientContentRow) {
    return {
        id: row.id,
        content_type: row.contentType,
        title: row.title,
        slug: row.slug,
        summary: row.summary,
        content: row.content,
        icon_key: row.iconKey,
        category: row.category,
        file_url: row.fileUrl,
        file_name: row.fileName,
        image_url: row.imageUrl,
        seo_metadata: row.seoMetadata,
        order_index: row.orderIndex,
        is_published: row.isPublished,
        published_at: row.publishedAt,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}
