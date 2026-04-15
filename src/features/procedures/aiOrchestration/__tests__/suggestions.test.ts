import { describe, expect, it } from 'vitest';
import { getProcedureTypingSuggestions } from '../suggestions';

describe('getProcedureTypingSuggestions', () => {
    it('returns slug preview for procedure name', () => {
        const s = getProcedureTypingSuggestions('procedure_name', 'Powiększanie piersi Warszawa', {
            locale: 'pl',
            mode: 'full',
        });
        expect(s.some((x) => x.kind === 'slug')).toBe(true);
    });

    it('limits output in conservative mode', () => {
        const long =
            'abcdefghijklmnopabcdefghijklmnopabcdefghijklmnopabcdefghijklmnopabcdefghijklmnop';
        const full = getProcedureTypingSuggestions('procedure_name', long, {
            locale: 'en',
            mode: 'full',
        });
        const cons = getProcedureTypingSuggestions('procedure_name', long, {
            locale: 'en',
            mode: 'conservative',
        });
        expect(cons.length).toBeLessThanOrEqual(full.length);
    });
});
