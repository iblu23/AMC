import { test, expect } from '@playwright/test';

interface ProcedureSummary {
    slug?: string;
}

interface ProceduresResponse {
    success?: boolean;
    data?: ProcedureSummary[];
}

async function dismissCookieDialogIfPresent(page: import('@playwright/test').Page) {
    const cookieDialog = page.getByRole('dialog').first();
    if (await cookieDialog.isVisible({ timeout: 1500 }).catch(() => false)) {
        const acceptButton = cookieDialog
            .getByRole('button', { name: /Zaakceptuj|Akceptuj|Accept|Zgadzam/i })
            .first();
        if (await acceptButton.isVisible({ timeout: 1000 }).catch(() => false)) {
            await acceptButton.click({ force: true });
        }
    }
}

async function getFirstProcedureSlug(
    request: import('@playwright/test').APIRequestContext
): Promise<string | null> {
    const response = await request.get('/api/procedures?active_only=true&lang=pl');
    if (!response.ok()) {
        return null;
    }

    const body = (await response.json()) as ProceduresResponse;
    const slug = body.data?.find(
        (item) => typeof item.slug === 'string' && item.slug.length > 0
    )?.slug;

    return slug ?? null;
}

test.describe('Procedures deep-link modal routing', () => {
    test('direct slug navigation shows modal and closes back to list page', async ({
        page,
        request,
    }) => {
        const slug = await getFirstProcedureSlug(request);
        test.skip(!slug, 'No active procedures available for modal deep-link regression test');

        await page.goto(`/pl/zabiegi/${slug}`, { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        await expect(page.locator('[data-bp="procedure-modal"]')).toBeVisible({
            timeout: 10000,
        });
        await expect(page).toHaveURL(/\/pl\/(zabiegi|procedures)\/[^/]+$/);

        await page.locator('[data-bp="procedure-modal"] button').first().click({ force: true });

        await expect(page).toHaveURL(/\/pl\/(zabiegi|procedures)$/);
        await expect(page.locator('[data-bp="procedure-filters"]')).toBeVisible();
    });

    test('alias route /procedures/[slug] also renders modal and closes correctly', async ({
        page,
        request,
    }) => {
        const slug = await getFirstProcedureSlug(request);
        test.skip(!slug, 'No active procedures available for alias-route modal regression test');

        await page.goto(`/pl/procedures/${slug}`, { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        await expect(page.locator('[data-bp="procedure-modal"]')).toBeVisible({
            timeout: 10000,
        });
        await expect(page).toHaveURL(/\/pl\/(zabiegi|procedures)\/[^/]+$/);

        await page.locator('[data-bp="procedure-modal"] button').first().click({ force: true });

        await expect(page).toHaveURL(/\/pl\/(zabiegi|procedures)$/);
        await expect(page.locator('[data-bp="procedure-filters"]')).toBeVisible();
    });
});
