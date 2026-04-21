import { z } from 'zod';
import { procedurePriceCurrencySchema } from './currency';

const isoDateSchema = z
    .string()
    .trim()
    .refine(
        (value) =>
            /^\d{4}-\d{2}-\d{2}$/.test(value) ||
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value),
        'Invalid date format'
    );

export const procedurePricingLocalizedTextSchema = z
    .object({
        pl: z.string().trim().optional(),
        en: z.string().trim().optional(),
        de: z.string().trim().optional(),
    })
    .refine((value) => Boolean(value.pl || value.en || value.de), 'At least one label is required');

export const procedurePricingValiditySchema = z
    .object({
        validFrom: isoDateSchema.nullish(),
        validUntil: isoDateSchema.nullish(),
    })
    .refine(
        (value) => {
            if (!value.validFrom || !value.validUntil) return true;
            return new Date(value.validUntil).getTime() >= new Date(value.validFrom).getTime();
        },
        {
            message: 'validUntil must be after validFrom',
            path: ['validUntil'],
        }
    );

export const procedurePricingQuantityConfigSchema = z.object({
    default: z.coerce.number().int().min(0).optional(),
    min: z.coerce.number().int().min(0).optional(),
    max: z.coerce.number().int().min(0).optional(),
    step: z.coerce.number().int().min(1).optional(),
});

export const procedurePricingTierSchema = z
    .object({
        id: z.string().trim().min(1),
        minQuantity: z.coerce.number().int().min(1),
        maxQuantity: z.coerce.number().int().min(1).optional(),
        unitAmountPln: z.coerce.number().finite().min(0),
    })
    .refine((value) => value.maxQuantity == null || value.maxQuantity >= value.minQuantity, {
        message: 'maxQuantity must be greater than or equal to minQuantity',
        path: ['maxQuantity'],
    });

const procedurePricingPromotionSchema = z.object({
    id: z.string().trim().min(1),
    label: procedurePricingLocalizedTextSchema,
    discountType: z.enum(['percentage', 'fixed']),
    value: z.coerce.number().finite().min(0),
    appliesTo: z.enum(['grand_total', 'included', 'additional']).optional(),
    stackable: z.boolean().optional(),
    validity: procedurePricingValiditySchema.optional(),
});

const procedurePricingDynamicRuleSchema = z.object({
    id: z.string().trim().min(1),
    label: procedurePricingLocalizedTextSchema.optional(),
    ruleType: z.enum(['weekday', 'weekend', 'date_range', 'quantity_threshold']),
    adjustmentType: z.enum(['percentage', 'fixed']),
    value: z.coerce.number().finite(),
    applyOn: z.enum(['grand_total', 'additional']).optional(),
    validity: procedurePricingValiditySchema.optional(),
    conditions: z
        .object({
            weekdays: z.array(z.coerce.number().int().min(0).max(6)).max(7).optional(),
            minQuantity: z.coerce.number().int().min(1).optional(),
        })
        .optional(),
});

const procedurePricingTaxConfigSchema = z.object({
    enabled: z.boolean(),
    rate: z.coerce.number().finite().min(0).max(100),
    mode: z.enum(['exclusive', 'inclusive']),
    label: z.string().trim().max(120).optional(),
});

const procedurePricingCostConfigSchema = z.object({
    baseCostPln: z.coerce.number().finite().min(0).optional(),
    overheadCostPln: z.coerce.number().finite().min(0).optional(),
    targetMarginPercent: z.coerce.number().finite().min(0).max(100).optional(),
});

const procedurePricingAdvancedConfigSchema = z.object({
    promotions: z.array(procedurePricingPromotionSchema).max(50).optional(),
    dynamicRules: z.array(procedurePricingDynamicRuleSchema).max(50).optional(),
    tax: procedurePricingTaxConfigSchema.optional(),
    cost: procedurePricingCostConfigSchema.optional(),
});

export const procedurePriceComponentSchema = z
    .object({
        id: z.string().trim().min(1),
        key: z.string().trim().min(1),
        type: z.enum(['base', 'addon', 'anesthesia', 'accommodation', 'supplementary', 'custom']),
        label: procedurePricingLocalizedTextSchema,
        description: procedurePricingLocalizedTextSchema.optional(),
        amountPln: z.coerce.number().finite().min(0),
        chargeType: z.enum(['included', 'additional']),
        recurrence: z.enum(['one_time', 'per_day', 'per_unit']),
        billingUnitLabel: procedurePricingLocalizedTextSchema.optional(),
        defaultSelected: z.boolean().optional(),
        required: z.boolean().optional(),
        quantity: procedurePricingQuantityConfigSchema.nullish(),
        tiers: z.array(procedurePricingTierSchema).max(20).optional(),
        validity: procedurePricingValiditySchema.optional(),
        sortOrder: z.coerce.number().int().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
    })
    .refine(
        (value) => {
            if (value.recurrence === 'one_time') return true;
            return value.quantity != null;
        },
        {
            message: 'Recurring and per-unit components require quantity configuration',
            path: ['quantity'],
        }
    );

export const procedurePriceGroupSchema = z
    .object({
        id: z.string().trim().min(1),
        key: z.string().trim().min(1),
        label: procedurePricingLocalizedTextSchema,
        description: procedurePricingLocalizedTextSchema.optional(),
        selectionMode: z.enum(['single', 'multiple']),
        isCollapsible: z.boolean().optional(),
        sortOrder: z.coerce.number().int().optional(),
        components: z.array(procedurePriceComponentSchema).min(1),
    })
    .refine(
        (value) =>
            new Set(value.components.map((component) => component.key)).size ===
            value.components.length,
        {
            message: 'Component keys must be unique within a group',
            path: ['components'],
        }
    );

export const procedurePricingConfigSchema = z
    .object({
        version: z.literal(1),
        baseCurrency: z.literal('PLN').default('PLN'),
        title: procedurePricingLocalizedTextSchema.optional(),
        description: procedurePricingLocalizedTextSchema.optional(),
        displayMode: z.enum(['from', 'exact']).optional(),
        validity: procedurePricingValiditySchema.optional(),
        notes: procedurePricingLocalizedTextSchema.optional(),
        groups: z.array(procedurePriceGroupSchema).min(1),
        advanced: procedurePricingAdvancedConfigSchema.optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
    })
    .refine(
        (value) => new Set(value.groups.map((group) => group.key)).size === value.groups.length,
        {
            message: 'Group keys must be unique',
            path: ['groups'],
        }
    );

export const procedurePricingSelectionValueSchema = z.object({
    selected: z.boolean().optional(),
    quantity: z.coerce.number().int().min(0).optional(),
});

export const procedurePricingSelectionsSchema = z.record(
    z.string().trim().min(1),
    procedurePricingSelectionValueSchema
);

export const procedurePricingRequestSchema = z.object({
    currency: procedurePriceCurrencySchema.optional(),
    lang: z.enum(['pl', 'en', 'de']).optional(),
    pricingDate: isoDateSchema.optional(),
    staffId: z.coerce.number().int().positive().optional(),
    selections: procedurePricingSelectionsSchema.optional(),
});
