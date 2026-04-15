import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import StructuredData from '../StructuredData';
import type { JsonLd } from '@/lib/medicalSchema';

vi.mock('next/script', () => ({
    default: ({ children, ...props }: React.ComponentProps<'script'>) => (
        <script {...props}>{children}</script>
    ),
}));

describe('StructuredData', () => {
    it('renders multiple schemas for a shared testId without duplicate key warnings', () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        const schemas: JsonLd[] = [
            {
                '@context': 'https://schema.org',
                '@type': 'MedicalClinic',
                name: 'Art Medical Center',
            },
            {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'Art Medical Center',
            },
        ];

        const { container } = render(<StructuredData data={schemas} testId="our-center" />);

        const jsonLdScripts = container.querySelectorAll('script[type="application/ld+json"]');
        const hasDuplicateKeyWarning = consoleErrorSpy.mock.calls.some((call) =>
            call.some(
                (argument) =>
                    typeof argument === 'string' &&
                    argument.includes('Encountered two children with the same key')
            )
        );

        expect(jsonLdScripts).toHaveLength(2);
        expect(hasDuplicateKeyWarning).toBe(false);

        consoleErrorSpy.mockRestore();
    });

    it('renders one merged @graph script when combine is enabled', () => {
        const schemas: JsonLd[] = [
            {
                '@context': 'https://schema.org',
                '@type': 'MedicalClinic',
                name: 'Art Medical Center',
            },
            {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'AMC',
            },
        ];

        const { container } = render(
            <StructuredData
                combine
                data={schemas}
                scriptId="structured-data-test"
                testId="our-center"
            />
        );

        const jsonLdScripts = container.querySelectorAll('script[type="application/ld+json"]');

        expect(jsonLdScripts).toHaveLength(1);
        expect(jsonLdScripts[0]?.id).toBe('structured-data-test');
        expect(jsonLdScripts[0]?.innerHTML).toContain('"@graph"');
        expect(jsonLdScripts[0]?.innerHTML).toContain('MedicalClinic');
        expect(jsonLdScripts[0]?.innerHTML).toContain('Organization');
    });
});
