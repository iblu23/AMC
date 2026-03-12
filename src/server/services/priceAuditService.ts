import { query } from '@/db/drizzle';
import type { PriceAuditMetadata, PriceChangeType } from '@/domains/price-management/types';

export type PriceAuditActor = {
    changedBy: number | null;
    changedByName: string | null;
    ipAddress: string | null;
    userAgent: string | null;
};

export type PriceAuditPayload = {
    procedureId: number | null;
    staffId: number | null;
    changeType: PriceChangeType;
    oldPrice: number | null;
    newPrice: number | null;
    oldPriceText: string | null;
    newPriceText: string | null;
    oldPricingConfig: unknown;
    newPricingConfig: unknown;
    metadata: PriceAuditMetadata | null;
} & PriceAuditActor;

export async function recordPriceAuditEntry(entry: PriceAuditPayload): Promise<void> {
    try {
        await query(
            `INSERT INTO price_audit_log
                (procedure_id, staff_id, change_type, old_price, new_price,
                 old_price_text, new_price_text, old_pricing_config, new_pricing_config,
                 metadata, changed_by, changed_by_name, ip_address, user_agent, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())`,
            [
                entry.procedureId,
                entry.staffId,
                entry.changeType,
                entry.oldPrice,
                entry.newPrice,
                entry.oldPriceText,
                entry.newPriceText,
                entry.oldPricingConfig ? JSON.stringify(entry.oldPricingConfig) : null,
                entry.newPricingConfig ? JSON.stringify(entry.newPricingConfig) : null,
                entry.metadata ? JSON.stringify(entry.metadata) : null,
                entry.changedBy,
                entry.changedByName,
                entry.ipAddress,
                entry.userAgent,
            ]
        );
    } catch {
        // Audit failures must never block the main mutation path.
    }
}
