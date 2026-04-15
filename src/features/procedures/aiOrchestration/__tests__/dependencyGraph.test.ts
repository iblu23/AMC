import { describe, expect, it } from 'vitest';
import { getDependentsOf, getTransitiveDependents } from '../dependencyGraph';

describe('dependencyGraph', () => {
    it('returns direct dependents for procedure_name', () => {
        const d = getDependentsOf('procedure_name');
        expect(d).toContain('h1');
        expect(d).toContain('slug');
        expect(d).toContain('structured_sections');
    });

    it('returns transitive dependents', () => {
        const t = getTransitiveDependents('procedure_name');
        expect(t.length).toBeGreaterThan(3);
        expect(new Set(t).has('structured_sections')).toBe(true);
    });
});
