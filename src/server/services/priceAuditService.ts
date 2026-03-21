import { db } from '@/db/drizzle';
import { priceAuditLog } from '@/db/schema';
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
        await db.insert(priceAuditLog).values({
            procedureId: entry.procedureId,
            staffId: entry.staffId,
            changeType: entry.changeType,
            oldPrice: entry.oldPrice != null ? String(entry.oldPrice) : null,
            newPrice: entry.newPrice != null ? String(entry.newPrice) : null,
            oldPriceText: entry.oldPriceText,
            newPriceText: entry.newPriceText,
            oldPricingConfig: entry.oldPricingConfig ?? null,
            newPricingConfig: entry.newPricingConfig ?? null,
            metadata: entry.metadata ?? null,
            changedBy: entry.changedBy,
            changedByName: entry.changedByName,
            ipAddress: entry.ipAddress,
            userAgent: entry.userAgent,
        });
    } catch {
        // Audit failures must never block the main mutation path.
    }
}
