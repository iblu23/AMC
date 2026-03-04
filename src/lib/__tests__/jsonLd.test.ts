import { describe, expect, it } from 'vitest';
import { buildJsonLdScriptTag, serializeJsonLd } from '../jsonLd';

describe('jsonLd serialization safety', () => {
    it('escapes script-breaking and unsafe characters while preserving JSON validity', () => {
        const payload = {
            text: '</script><script>alert(1)</script> & unsafe',
            separators: 'line\u2028paragraph\u2029end',
        };

        const serialized = serializeJsonLd(payload);

        expect(serialized).not.toContain('</script>');
        expect(serialized).not.toContain('<script>');
        expect(serialized).not.toContain('&');
        expect(serialized).not.toContain(String.fromCharCode(0x2028));
        expect(serialized).not.toContain(String.fromCharCode(0x2029));

        const parsed = JSON.parse(serialized) as typeof payload;
        expect(parsed).toEqual(payload);
    });

    it('builds script tag without raw closing script token in payload', () => {
        const scriptTag = buildJsonLdScriptTag({ name: '</script>' });

        expect(scriptTag.startsWith('<script type="application/ld+json">')).toBe(true);
        expect(scriptTag.endsWith('</script>')).toBe(true);
        const content = scriptTag
            .replace(/^<script type="application\/ld\+json">/, '')
            .replace(/<\/script>$/, '');
        expect(content).not.toContain('</script>');
        expect(content).toContain('\\u003c/script\\u003e');
    });

    it('supports pretty serialization without weakening escaping', () => {
        const pretty = serializeJsonLd({ name: '</script>' }, true);

        expect(pretty).toContain('\n  "name": ');
        expect(pretty).toContain('\\u003c/script\\u003e');
        expect(() => JSON.parse(pretty)).not.toThrow();
    });
});
