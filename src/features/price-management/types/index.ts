import type { ProcedurePricingConfig } from '@/domains/procedures/types/pricing';

/** Change types tracked in the price audit log */
export type PriceChangeType =
    | 'create'
    | 'update'
    | 'bulk_update'
    | 'archive'
    | 'restore'
    | 'duplicate'
    | 'doctor_override_create'
    | 'doctor_override_update'
    | 'doctor_override_delete';

/** Supported currencies */
export type SupportedCurrency = 'PLN' | 'EUR' | 'USD';

/** Tax calculation mode */
export type TaxMode = 'gross' | 'net';

/** Price entry status */
export type PriceEntryStatus = 'active' | 'inactive' | 'archived';

export interface PriceAdditionalCostItem {
    label: string;
    amount: number;
    amountMode?: 'exact' | 'range';
    amountMin?: number;
    amountMax?: number;
    /** Included in minimum total sum; always selected when computing min */
    required?: boolean;
    /** Counts toward maximum allowed amount (e.g. optional anesthesia); selected for max calculation */
    countsTowardMax?: boolean;
}

/** Computed selection flags for additional costs */
export interface PriceAdditionalCostSelection {
    selectedForMin: boolean;
    selectedForMax: boolean;
}

/**
 * Determines which additional costs should be auto-selected for min/max totals.
 * - selectedForMin: cost is required and included in minimum total
 * - selectedForMax: cost is required OR counts toward max (e.g. optional anesthesia)
 */
export function getAdditionalCostSelection(
    cost: PriceAdditionalCostItem
): PriceAdditionalCostSelection {
    const required = cost.required === true;
    const countsTowardMax = cost.countsTowardMax === true;
    return {
        selectedForMin: required,
        selectedForMax: required || countsTowardMax,
    };
}

/** Price audit log entry */
export interface PriceAuditEntry {
    id: number;
    procedure_id: number | null;
    procedure_name?: string;
    staff_id: number | null;
    staff_name?: string;
    change_type: PriceChangeType;
    old_price: number | null;
    new_price: number | null;
    old_price_text: string | null;
    new_price_text: string | null;
    old_pricing_config: ProcedurePricingConfig | null;
    new_pricing_config: ProcedurePricingConfig | null;
    metadata: PriceAuditMetadata | null;
    changed_by: number | null;
    changed_by_name: string | null;
    ip_address: string | null;
    created_at: string;
}

/** Metadata stored alongside audit entries */
export interface PriceAuditMetadata {
    reason?: string;
    bulk_update_id?: string;
    affected_count?: number;
    tax_rate?: number;
    currency?: SupportedCurrency;
    [key: string]: unknown;
}

/** Unified price entry representing a procedure's pricing in the manager */
export interface PriceEntry {
    id: number;
    procedure_id: number | null;
    procedure_name: string | null;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    subcategory_id?: number | null;
    short_description: string | null;
    description: string | null;
    additional_fields: Record<string, string> | null;
    additional_costs: PriceAdditionalCostItem[] | null;
    exact_price: number | null;
    price_range_min: number | null;
    price_range_max: number | null;
    price: number;
    price_text: string | null;
    pricing_config: ProcedurePricingConfig | null;
    duration_minutes: number;
    image_url: string | null;
    is_active: boolean;
    is_archived: boolean;
    is_price_list_only: boolean;
    is_featured: boolean;
    service_id: number | null;
    service_name: string | null;
    assigned_staff_count: number;
    assigned_staff_ids: number[];
    doctor_override_count: number;
    created_at: string;
    updated_at: string;
}

/** Summary statistics for the price manager dashboard */
export interface PriceManagerStats {
    total_entries: number;
    active_entries: number;
    archived_entries: number;
    categories_count: number;
    average_price: number;
    min_price: number;
    max_price: number;
    doctor_overrides_count: number;
    recent_changes_count: number;
}

/** Bulk price update item */
export interface BulkPriceUpdateItem {
    id: number;
    price: number;
    price_text?: string | null;
}

/** Bulk price update request */
export interface BulkPriceUpdateRequest {
    updates: BulkPriceUpdateItem[];
    reason?: string;
}

/** Price export row for financial reporting */
export interface PriceExportRow {
    entry_id: number;
    name: string;
    category: string;
    subcategory: string;
    price_pln: number;
    price_eur: number | null;
    price_usd: number | null;
    price_text: string;
    status: PriceEntryStatus;
    duration_minutes: number;
    doctor_overrides: number;
    last_changed: string;
    last_changed_by: string;
}

/** Filter parameters for querying price entries */
export interface PriceEntryFilters {
    search?: string;
    category?: string;
    status?: PriceEntryStatus;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: 'name' | 'price' | 'category' | 'updated_at' | 'created_at';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
}

/** Filter parameters for querying audit log */
export interface PriceAuditFilters {
    procedure_id?: number;
    staff_id?: number;
    change_type?: PriceChangeType;
    changed_by?: number;
    from_date?: string;
    to_date?: string;
    page?: number;
    limit?: number;
}

/** Response shape for paginated results */
export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

/** Price duplicate request */
export interface PriceDuplicateRequest {
    source_id: number;
    name: string;
    slug?: string;
    price_multiplier?: number;
}

/** Price-list-only entry creation request */
export interface PriceCreateRequest {
    name: string;
    slug?: string;
    category?: string | null;
    subcategory?: string | null;
    subcategory_id?: number | null;
    short_description?: string | null;
    description?: string | null;
    additional_fields?: Record<string, string> | null;
    additional_costs?: PriceAdditionalCostItem[] | null;
    exact_price?: number | null;
    price_range_min?: number | null;
    price_range_max?: number | null;
    price: number;
    price_text?: string | null;
    pricing_config?: ProcedurePricingConfig | null;
    duration_minutes?: number;
    is_active?: boolean;
}

/** Archive/restore request */
export interface PriceArchiveRequest {
    ids: number[];
    reason?: string;
}

/** Tax calculation config */
export interface TaxConfig {
    rate: number;
    mode: TaxMode;
    label: string;
}

/** Insurance compatibility info */
export interface InsuranceBillingInfo {
    procedure_code?: string;
    insurance_category?: string;
    reimbursement_eligible: boolean;
    max_reimbursement?: number;
    notes?: string;
}
