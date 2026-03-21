import { procedureCategories } from '@/db/schema';

export type CategorySelect = typeof procedureCategories.$inferSelect;

export function toApiRow(row: CategorySelect) {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        icon_url: row.iconUrl,
        background_image_url: row.backgroundImageUrl,
        order_index: row.orderIndex,
        is_active: row.isActive === 1,
        created_at: row.createdAt.toISOString(),
        updated_at: row.updatedAt.toISOString(),
    };
}
