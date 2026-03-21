import { testimonials } from '@/db/schema';

export type TestimonialRow = typeof testimonials.$inferSelect;

export function toTestimonialApiRow(row: TestimonialRow) {
    return {
        id: row.id,
        author: row.author,
        content: row.content,
        rating: row.rating,
        procedure_name: row.procedureName,
        doctor_name: row.doctorName,
        review_date: row.reviewDate,
        source: row.source,
        external_id: row.externalId,
        is_visible: row.isVisible,
        order_index: row.orderIndex,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}
