/**
 * Legacy procedure category types.
 * Categories and their media are now fully managed in the database
 * (`procedure_categories` table) and exposed via the admin API.
 *
 * This module intentionally exports an empty array to avoid any
 * hardcoded procedure category data in the frontend.
 */

export interface ProcedureItem {
    key: string;
    image?: string;
}

export interface ProcedureSubcategory {
    key: string;
    items: ProcedureItem[];
}

export interface ProcedureCategory {
    key: string;
    iconName?: string;
    iconColor?: string;
    subcategories?: ProcedureSubcategory[];
    items?: ProcedureItem[];
}

export const procedureCategories: ProcedureCategory[] = [];

