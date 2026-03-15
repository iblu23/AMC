import { describe, expect, it } from 'vitest';
import {
    procedureDoctorPriceCreateSchema,
    procedureDoctorPriceUpdateSchema,
} from './procedureDoctorPrices';

describe('procedureDoctorPrices validator', () => {
    it('normalizes malformed pricing_config to null on create payload', () => {
        const parsed = procedureDoctorPriceCreateSchema.parse({
            procedure_id: 11,
            staff_id: 7,
            price: 4200,
            price_text: '4 200 zł',
            pricing_config: {
                version: 1,
                baseCurrency: 'PLN',
                groups: [
                    {
                        id: 'broken-group',
                        key: 'broken-group',
                        selectionMode: 'multiple',
                        components: [],
                    },
                ],
            },
        });

        expect(parsed.pricing_config).toBeNull();
    });

    it('normalizes malformed pricing_config to null on update payload', () => {
        const parsed = procedureDoctorPriceUpdateSchema.parse({
            price: 4700,
            pricing_config: {
                version: 1,
                baseCurrency: 'PLN',
                groups: [],
            },
        });

        expect(parsed.pricing_config).toBeNull();
    });
});
