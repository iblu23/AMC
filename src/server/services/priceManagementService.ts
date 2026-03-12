import { query } from '@/db/drizzle';
import type {
    PriceEntry,
    PriceManagerStats,
    PriceAuditEntry,
    PaginatedResponse,
    PriceExportRow,
    PriceChangeType,
    PriceAuditMetadata,
} from '@/domains/price-management/types';
import type { PriceEntryFiltersInput, PriceAuditFiltersInput } from '@/domains/price-management';
import { formatCurrencyValue } from '@/lib/currency';
import { convertFromPln } from '@/server/services/exchangeRatesService';
import { getFixedExchangeRatesSnapshot } from '@/lib/fixedExchangeRates';
import { recordPriceAuditEntry } from '@/server/services/priceAuditService';
import { syncProcedurePricingFields } from '@/server/services/procedurePricingSyncService';

// ─── Price Entries (Procedures with pricing) ─────────────

export async function listPriceEntries(
    filters: PriceEntryFiltersInput
): Promise<PaginatedResponse<PriceEntry>> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;
    const offset = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'name';
    const sortOrder = filters.sortOrder ?? 'asc';

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.search) {
        conditions.push(
            `(LOWER(p.name) LIKE $${paramIndex} OR LOWER(p.description) LIKE $${paramIndex} OR LOWER(p.category) LIKE $${paramIndex})`
        );
        params.push(`%${filters.search.toLowerCase()}%`);
        paramIndex++;
    }

    if (filters.category) {
        conditions.push(`p.category = $${paramIndex}`);
        params.push(filters.category);
        paramIndex++;
    }

    if (filters.status === 'active') {
        conditions.push('p.is_active = 1 AND p.is_archived = 0');
    } else if (filters.status === 'inactive') {
        conditions.push('p.is_active = 0 AND p.is_archived = 0');
    } else if (filters.status === 'archived') {
        conditions.push('p.is_archived = 1');
    }

    if (filters.minPrice != null) {
        conditions.push(`CAST(p.price AS numeric) >= $${paramIndex}`);
        params.push(filters.minPrice);
        paramIndex++;
    }

    if (filters.maxPrice != null) {
        conditions.push(`CAST(p.price AS numeric) <= $${paramIndex}`);
        params.push(filters.maxPrice);
        paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumn: Record<string, string> = {
        name: 'p.name',
        price: 'CAST(p.price AS numeric)',
        category: 'p.category',
        updated_at: 'p.updated_at',
        created_at: 'p.created_at',
    };
    const orderBy = `${sortColumn[sortBy] ?? 'p.name'} ${sortOrder === 'desc' ? 'DESC' : 'ASC'}`;

    const countResult = await query(
        `SELECT COUNT(*) as total FROM procedures p ${whereClause}`,
        params
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
        `SELECT 
            p.id, p.name, p.slug, p.category, p.subcategory, p.description,
            p.price, p.price_text, p.pricing_config, p.duration_minutes,
            p.image_url, p.is_active, p.is_archived, p.is_featured,
            p.service_id, s.name as service_name,
            p.staff_ids, p.created_at, p.updated_at,
            COALESCE(
                (SELECT COUNT(*) FROM staff_procedures sp WHERE sp.procedure_id = p.id),
                0
            ) as assigned_staff_count,
            COALESCE(
                (SELECT json_agg(sp.staff_id) FROM staff_procedures sp WHERE sp.procedure_id = p.id),
                '[]'::json
            ) as assigned_staff_ids_arr,
            COALESCE(
                (SELECT COUNT(*) FROM doctor_procedure_prices dp WHERE dp.procedure_id = p.id),
                0
            ) as doctor_override_count
        FROM procedures p
        LEFT JOIN services s ON p.service_id = s.id
        ${whereClause}
        ORDER BY ${orderBy}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        dataParams
    );

    const data: PriceEntry[] = dataResult.rows.map((row) => ({
        id: row.id as number,
        name: row.name as string,
        slug: row.slug as string,
        category: (row.category as string) ?? null,
        subcategory: (row.subcategory as string) ?? null,
        description: (row.description as string) ?? null,
        price: Number(row.price) || 0,
        price_text: (row.price_text as string) ?? null,
        pricing_config: row.pricing_config ?? null,
        duration_minutes: (row.duration_minutes as number) ?? 0,
        image_url: (row.image_url as string) ?? null,
        is_active: row.is_active === 1,
        is_archived: row.is_archived === 1,
        is_featured: row.is_featured === 1,
        service_id: (row.service_id as number) ?? null,
        service_name: (row.service_name as string) ?? null,
        assigned_staff_count: Number(row.assigned_staff_count) || 0,
        assigned_staff_ids: Array.isArray(row.assigned_staff_ids_arr)
            ? row.assigned_staff_ids_arr
            : [],
        doctor_override_count: Number(row.doctor_override_count) || 0,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));

    return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}

// ─── Dashboard Stats ─────────────

export async function getPriceManagerStats(): Promise<PriceManagerStats> {
    const result = await query(`
        SELECT
            COUNT(*) as total_procedures,
            COUNT(*) FILTER (WHERE is_active = 1 AND is_archived = 0) as active_procedures,
            COUNT(*) FILTER (WHERE is_archived = 1) as archived_procedures,
            COUNT(DISTINCT category) FILTER (WHERE category IS NOT NULL) as categories_count,
            COALESCE(AVG(CAST(price AS numeric)) FILTER (WHERE is_active = 1), 0) as average_price,
            COALESCE(MIN(CAST(price AS numeric)) FILTER (WHERE is_active = 1 AND CAST(price AS numeric) > 0), 0) as min_price,
            COALESCE(MAX(CAST(price AS numeric)) FILTER (WHERE is_active = 1), 0) as max_price
        FROM procedures
    `);

    const overridesResult = await query('SELECT COUNT(*) as count FROM doctor_procedure_prices');

    const recentResult = await query(
        "SELECT COUNT(*) as count FROM price_audit_log WHERE created_at > NOW() - INTERVAL '30 days'"
    );

    const row = result.rows[0] ?? {};
    return {
        total_procedures: Number(row.total_procedures) || 0,
        active_procedures: Number(row.active_procedures) || 0,
        archived_procedures: Number(row.archived_procedures) || 0,
        categories_count: Number(row.categories_count) || 0,
        average_price: Math.round((Number(row.average_price) || 0) * 100) / 100,
        min_price: Number(row.min_price) || 0,
        max_price: Number(row.max_price) || 0,
        doctor_overrides_count: Number(overridesResult.rows[0]?.count) || 0,
        recent_changes_count: Number(recentResult.rows[0]?.count) || 0,
    };
}

// ─── Categories ─────────────

export async function listPriceCategories(): Promise<
    { category: string; count: number; avgPrice: number }[]
> {
    const result = await query(`
        SELECT 
            COALESCE(category, 'Inne') as category,
            COUNT(*) as count,
            COALESCE(AVG(CAST(price AS numeric)), 0) as avg_price
        FROM procedures
        WHERE is_archived = 0
        GROUP BY category
        ORDER BY category ASC
    `);

    return result.rows.map((row) => ({
        category: (row.category as string) || 'Inne',
        count: Number(row.count) || 0,
        avgPrice: Math.round((Number(row.avg_price) || 0) * 100) / 100,
    }));
}

// ─── Single Price Update ─────────────

export async function updatePriceEntry(
    procedureId: number,
    price: number,
    priceText: string | null | undefined,
    pricingConfig: unknown,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<void> {
    const current = await query(
        'SELECT price, price_text, pricing_config FROM procedures WHERE id = $1',
        [procedureId]
    );

    if (current.rows.length === 0) {
        throw new PriceManagementError('Procedure not found', 404);
    }

    const oldPrice = Number(current.rows[0].price) || 0;
    const oldPriceText = current.rows[0].price_text as string | null;
    const oldPricingConfig = current.rows[0].pricing_config;

    const nextPricing = syncProcedurePricingFields({
        existing: {
            price: oldPrice,
            priceText: oldPriceText,
            pricingConfig: oldPricingConfig,
        },
        updates: {
            price,
            priceText,
            pricingConfig,
        },
        priceTextPolicy: 'preserve',
    });

    await query(
        'UPDATE procedures SET price = $1, price_text = $2, pricing_config = $3, updated_at = NOW() WHERE id = $4',
        [
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            procedureId,
        ]
    );

    // Record in legacy price_history for backward compatibility
    await query(
        'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by, changed_at) VALUES ($1, $2, $3, $4, NOW())',
        [procedureId, oldPrice, nextPricing.price, userId]
    );

    await recordPriceAuditEntry({
        procedureId,
        staffId: null,
        changeType: 'update',
        oldPrice,
        newPrice: nextPricing.price,
        oldPriceText,
        newPriceText: nextPricing.priceText,
        oldPricingConfig,
        newPricingConfig: nextPricing.pricingConfig,
        changedBy: userId,
        changedByName: userName,
        ipAddress,
        userAgent: null,
        metadata: null,
    });
}

// ─── Bulk Price Update ─────────────

export async function bulkUpdatePriceEntries(
    updates: { id: number; price: number; price_text?: string | null }[],
    reason: string | undefined,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ updated: number }> {
    const bulkUpdateId = crypto.randomUUID();

    for (const update of updates) {
        const current = await query(
            'SELECT price, price_text, pricing_config FROM procedures WHERE id = $1',
            [update.id]
        );

        if (current.rows.length === 0) continue;

        const oldPrice = Number(current.rows[0].price) || 0;
        const oldPriceText = current.rows[0].price_text as string | null;
        const oldPricingConfig = current.rows[0].pricing_config;

        const nextPricing = syncProcedurePricingFields({
            existing: {
                price: oldPrice,
                priceText: oldPriceText,
                pricingConfig: oldPricingConfig,
            },
            updates: {
                price: update.price,
                priceText: update.price_text,
            },
            priceTextPolicy: 'preserve',
        });

        await query(
            'UPDATE procedures SET price = $1, price_text = $2, pricing_config = $3, updated_at = NOW() WHERE id = $4',
            [
                nextPricing.price,
                nextPricing.priceText,
                nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
                update.id,
            ]
        );

        await query(
            'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by, changed_at) VALUES ($1, $2, $3, $4, NOW())',
            [update.id, oldPrice, nextPricing.price, userId]
        );

        await recordPriceAuditEntry({
            procedureId: update.id,
            staffId: null,
            changeType: 'bulk_update',
            oldPrice,
            newPrice: nextPricing.price,
            oldPriceText,
            newPriceText: nextPricing.priceText,
            oldPricingConfig,
            newPricingConfig: nextPricing.pricingConfig,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: { reason, bulk_update_id: bulkUpdateId, affected_count: updates.length },
        });
    }

    return { updated: updates.length };
}

// ─── Archive / Restore ─────────────

export async function archivePriceEntries(
    ids: number[],
    reason: string | undefined,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ archived: number }> {
    await query(
        'UPDATE procedures SET is_archived = 1, is_active = 0, updated_at = NOW() WHERE id = ANY($1)',
        [ids]
    );

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: id,
            staffId: null,
            changeType: 'archive',
            oldPrice: null,
            newPrice: null,
            oldPriceText: null,
            newPriceText: null,
            oldPricingConfig: null,
            newPricingConfig: null,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: { reason },
        });
    }

    return { archived: ids.length };
}

export async function restorePriceEntries(
    ids: number[],
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ restored: number }> {
    await query(
        'UPDATE procedures SET is_archived = 0, is_active = 1, updated_at = NOW() WHERE id = ANY($1)',
        [ids]
    );

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: id,
            staffId: null,
            changeType: 'restore',
            oldPrice: null,
            newPrice: null,
            oldPriceText: null,
            newPriceText: null,
            oldPricingConfig: null,
            newPricingConfig: null,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: null,
        });
    }

    return { restored: ids.length };
}

// ─── Duplicate ─────────────

export async function duplicatePriceEntry(
    sourceId: number,
    name: string,
    slug: string,
    priceMultiplier: number,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ id: number }> {
    const source = await query('SELECT * FROM procedures WHERE id = $1', [sourceId]);

    if (source.rows.length === 0) {
        throw new PriceManagementError('Source procedure not found', 404);
    }

    const src = source.rows[0];
    const oldPrice = Number(src.price) || 0;
    const oldPriceText = (src.price_text as string | null) ?? null;
    const oldPricingConfig = src.pricing_config;
    const newPrice = Math.round(oldPrice * priceMultiplier * 100) / 100;
    const nextPricing = syncProcedurePricingFields({
        existing: {
            price: oldPrice,
            priceText: oldPriceText,
            pricingConfig: oldPricingConfig,
        },
        updates: {
            price: newPrice,
            pricingConfig: oldPricingConfig,
        },
        priceTextPolicy: 'preserve',
    });

    const insertResult = await query(
        `INSERT INTO procedures (name, slug, category, subcategory, description, detailed_description,
            requirements, preparations, contraindications, adverse_events,
            price, price_text, pricing_config, duration_minutes, image_url,
            is_active, is_featured, is_archived, order_index, service_id, staff_ids,
            created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 0, 0, 0, 0, $16, $17, NOW(), NOW())
        RETURNING id`,
        [
            name,
            slug,
            src.category,
            src.subcategory,
            src.description,
            src.detailed_description,
            src.requirements,
            src.preparations,
            src.contraindications,
            src.adverse_events,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            src.duration_minutes,
            src.image_url,
            src.service_id,
            src.staff_ids ? JSON.stringify(src.staff_ids) : null,
        ]
    );

    const newId = insertResult.rows[0].id as number;

    await recordPriceAuditEntry({
        procedureId: newId,
        staffId: null,
        changeType: 'duplicate',
        oldPrice: null,
        newPrice: nextPricing.price,
        oldPriceText: null,
        newPriceText: nextPricing.priceText,
        oldPricingConfig: null,
        newPricingConfig: nextPricing.pricingConfig,
        changedBy: userId,
        changedByName: userName,
        ipAddress,
        userAgent: null,
        metadata: { source_id: sourceId, price_multiplier: priceMultiplier },
    });

    return { id: newId };
}

// ─── Audit Log ─────────────

export async function listPriceAuditLog(
    filters: PriceAuditFiltersInput
): Promise<PaginatedResponse<PriceAuditEntry>> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.procedure_id) {
        conditions.push(`a.procedure_id = $${paramIndex}`);
        params.push(filters.procedure_id);
        paramIndex++;
    }

    if (filters.staff_id) {
        conditions.push(`a.staff_id = $${paramIndex}`);
        params.push(filters.staff_id);
        paramIndex++;
    }

    if (filters.change_type) {
        conditions.push(`a.change_type = $${paramIndex}`);
        params.push(filters.change_type);
        paramIndex++;
    }

    if (filters.changed_by) {
        conditions.push(`a.changed_by = $${paramIndex}`);
        params.push(filters.changed_by);
        paramIndex++;
    }

    if (filters.from_date) {
        conditions.push(`a.created_at >= $${paramIndex}`);
        params.push(filters.from_date);
        paramIndex++;
    }

    if (filters.to_date) {
        conditions.push(`a.created_at <= $${paramIndex}`);
        params.push(filters.to_date);
        paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(
        `SELECT COUNT(*) as total FROM price_audit_log a ${whereClause}`,
        params
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
        `SELECT 
            a.*,
            p.name as procedure_name,
            st.name as staff_name_lookup
        FROM price_audit_log a
        LEFT JOIN procedures p ON a.procedure_id = p.id
        LEFT JOIN staff st ON a.staff_id = st.id
        ${whereClause}
        ORDER BY a.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        dataParams
    );

    const data: PriceAuditEntry[] = dataResult.rows.map((row) => ({
        id: row.id as number,
        procedure_id: row.procedure_id as number | null,
        procedure_name: (row.procedure_name as string) ?? undefined,
        staff_id: row.staff_id as number | null,
        staff_name: (row.staff_name_lookup as string) ?? undefined,
        change_type: row.change_type as PriceChangeType,
        old_price: row.old_price != null ? Number(row.old_price) : null,
        new_price: row.new_price != null ? Number(row.new_price) : null,
        old_price_text: (row.old_price_text as string) ?? null,
        new_price_text: (row.new_price_text as string) ?? null,
        old_pricing_config: row.old_pricing_config ?? null,
        new_pricing_config: row.new_pricing_config ?? null,
        metadata: row.metadata as PriceAuditMetadata | null,
        changed_by: row.changed_by as number | null,
        changed_by_name: (row.changed_by_name as string) ?? null,
        ip_address: (row.ip_address as string) ?? null,
        created_at: String(row.created_at),
    }));

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─── Export ─────────────

export async function exportPriceData(
    category: string | undefined,
    status: string | undefined,
    currency: 'PLN' | 'EUR' | 'USD'
): Promise<PriceExportRow[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (category) {
        conditions.push(`p.category = $${paramIndex}`);
        params.push(category);
        paramIndex++;
    }

    if (status === 'active') conditions.push('p.is_active = 1 AND p.is_archived = 0');
    else if (status === 'inactive') conditions.push('p.is_active = 0 AND p.is_archived = 0');
    else if (status === 'archived') conditions.push('p.is_archived = 1');

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
        `SELECT 
            p.id, p.name, COALESCE(p.category, 'Inne') as category,
            COALESCE(p.subcategory, '') as subcategory,
            p.price, p.price_text, p.is_active, p.is_archived,
            p.duration_minutes, p.updated_at,
            COALESCE((SELECT COUNT(*) FROM doctor_procedure_prices dp WHERE dp.procedure_id = p.id), 0) as doctor_overrides,
            (SELECT au.name FROM price_history ph LEFT JOIN admin_users au ON ph.changed_by = au.id WHERE ph.procedure_id = p.id ORDER BY ph.changed_at DESC LIMIT 1) as last_changed_by
        FROM procedures p
        ${whereClause}
        ORDER BY p.category ASC, p.name ASC`,
        params
    );

    let rates: ReturnType<typeof getFixedExchangeRatesSnapshot> | null = null;
    if (currency !== 'PLN') {
        try {
            rates = getFixedExchangeRatesSnapshot();
        } catch {
            rates = null;
        }
    }

    return result.rows.map((row) => {
        const pricePln = Number(row.price) || 0;
        let priceEur: number | null = null;
        let priceUsd: number | null = null;

        if (rates) {
            try {
                priceEur = convertFromPln(pricePln, 'EUR', rates) ?? null;
            } catch {
                priceEur = null;
            }
            try {
                priceUsd = convertFromPln(pricePln, 'USD', rates) ?? null;
            } catch {
                priceUsd = null;
            }
        }

        const isArchived = row.is_archived === 1;
        const isActive = row.is_active === 1;

        return {
            procedure_id: row.id as number,
            procedure_name: row.name as string,
            category: row.category as string,
            subcategory: row.subcategory as string,
            price_pln: pricePln,
            price_eur: priceEur,
            price_usd: priceUsd,
            price_text: (row.price_text as string) || formatCurrencyValue(pricePln, 'PLN'),
            status: isArchived
                ? ('archived' as const)
                : isActive
                  ? ('active' as const)
                  : ('inactive' as const),
            duration_minutes: (row.duration_minutes as number) || 0,
            doctor_overrides: Number(row.doctor_overrides) || 0,
            last_changed: String(row.updated_at),
            last_changed_by: (row.last_changed_by as string) || 'System',
        };
    });
}

// ─── Error class ─────────────

export class PriceManagementError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number = 400
    ) {
        super(message);
        this.name = 'PriceManagementError';
    }
}
