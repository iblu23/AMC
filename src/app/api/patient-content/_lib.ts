import { patientContent } from '@/db/schema';

export type PatientContentRow = typeof patientContent.$inferSelect;

/**
 * Explicit column set that predates migration 0025_eat_fields (medically_reviewed_by,
 * medically_reviewed_at, last_updated_at, citations). Using this in SELECT avoids a
 * production 500 when those columns are not yet present in the Neon DB.
 * Remove once migration 0025 is confirmed applied everywhere.
 */
export const safePatientContentColumns = {
    id: patientContent.id,
    contentType: patientContent.contentType,
    title: patientContent.title,
    slug: patientContent.slug,
    summary: patientContent.summary,
    content: patientContent.content,
    iconKey: patientContent.iconKey,
    category: patientContent.category,
    fileUrl: patientContent.fileUrl,
    fileName: patientContent.fileName,
    imageUrl: patientContent.imageUrl,
    seoMetadata: patientContent.seoMetadata,
    orderIndex: patientContent.orderIndex,
    isPublished: patientContent.isPublished,
    publishedAt: patientContent.publishedAt,
    createdAt: patientContent.createdAt,
    updatedAt: patientContent.updatedAt,
};

type SafeRow = Pick<
    PatientContentRow,
    | 'id'
    | 'contentType'
    | 'title'
    | 'slug'
    | 'summary'
    | 'content'
    | 'iconKey'
    | 'category'
    | 'fileUrl'
    | 'fileName'
    | 'imageUrl'
    | 'seoMetadata'
    | 'orderIndex'
    | 'isPublished'
    | 'publishedAt'
    | 'createdAt'
    | 'updatedAt'
>;

export function toPatientContentApiRow(row: SafeRow) {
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
