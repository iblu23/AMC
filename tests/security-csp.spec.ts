import { test, expect } from '@playwright/test';

const isDevelopment = process.env.NODE_ENV === 'development';

test.describe('CSP security regression', () => {
    test('serves nonce-based CSP without unsafe script directives', async ({ request }) => {
        const response = await request.get('/api');

        expect(response.ok()).toBeTruthy();

        const headers = response.headers();
        const csp = headers['content-security-policy'];
        expect(csp).toBeTruthy();
        expect(csp).toContain('script-src');
        expect(csp).toContain('script-src-elem');
        expect(csp).toMatch(/script-src[^;]*'nonce-[^']+'/);

        const scriptSrcDirective = csp
            .split(';')
            .find((directive) => directive.trim().startsWith('script-src '));
        const scriptSrcElemDirective = csp
            .split(';')
            .find((directive) => directive.trim().startsWith('script-src-elem '));

        expect(scriptSrcDirective).toBeTruthy();
        expect(scriptSrcElemDirective).toBeTruthy();
        expect(scriptSrcDirective).not.toContain("'unsafe-inline'");
        expect(scriptSrcElemDirective).not.toContain("'unsafe-inline'");
        if (isDevelopment) {
            expect(scriptSrcDirective).toContain("'unsafe-eval'");
            expect(scriptSrcElemDirective).toContain("'unsafe-eval'");
        } else {
            expect(scriptSrcDirective).not.toContain("'unsafe-eval'");
            expect(scriptSrcElemDirective).not.toContain("'unsafe-eval'");
        }
        expect(csp).toContain('media-src');
        expect(csp).toContain('https://*.r2.dev');
        expect(csp).toContain('report-uri /api/security/csp-report');

        const reportTo = headers['report-to'];
        const reportingEndpoints = headers['reporting-endpoints'];

        expect(reportTo).toContain('/api/security/csp-report');
        expect(reportingEndpoints).toContain('csp-endpoint="/api/security/csp-report"');
    });

    test('accepts CSP violation reports', async ({ request }) => {
        const response = await request.post('/api/security/csp-report', {
            headers: {
                'content-type': 'application/csp-report',
            },
            data: {
                'csp-report': {
                    'document-uri': 'http://localhost/en',
                    'violated-directive': 'script-src-elem',
                    'effective-directive': 'script-src-elem',
                    'blocked-uri': 'inline',
                    disposition: 'enforce',
                    status: 200,
                },
            },
        });

        expect(response.status()).toBe(204);
    });
});
