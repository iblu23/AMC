import { test } from '@playwright/test';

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

test('probe staff modal heading styles over time', async ({ page }) => {
    const apiResponse = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!apiResponse.ok()) {
        throw new Error(`Staff API failed: ${apiResponse.status()} ${apiResponse.statusText()}`);
    }

    const apiJson = (await apiResponse.json()) as {
        success?: boolean;
        data?: Array<{ slug?: string | null }>;
    };

    const firstSlug =
        apiJson.data?.find((item) => item.slug && item.slug.trim().length > 0)?.slug ?? null;
    if (!firstSlug) {
        throw new Error('No active staff slug available for modal probe');
    }

    const candidatePaths = [`/pl/zespol/${firstSlug}`, `/pl/team/${firstSlug}`];
    let openedPath: string | null = null;
    for (const path of candidatePaths) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        const hasModal = await page
            .locator('[data-bp="team-modal"] .staff-modal-heading-fixed')
            .first()
            .isVisible({ timeout: 2500 })
            .catch(() => false);

        if (hasModal) {
            openedPath = path;
            break;
        }
    }

    if (!openedPath) {
        throw new Error(`Could not open team modal for slug: ${firstSlug}`);
    }

    console.log(`STYLE_PROBE_OPENED_PATH=${openedPath}`);

    const heading = page.locator('[data-bp="team-modal"] .staff-modal-heading-fixed').first();
    const subtitle = page.locator('[data-bp="team-modal"] .staff-modal-heading-fixed').nth(1);

    await heading.waitFor({ state: 'visible', timeout: 10000 });
    await subtitle.waitFor({ state: 'visible', timeout: 10000 });

    const capture = async (label: string) => {
        const snapshot = await page.evaluate(() => {
            const nodes = Array.from(
                document.querySelectorAll('[data-bp="team-modal"] .staff-modal-heading-fixed')
            ) as HTMLElement[];

            const matchingRules: Array<{
                stylesheet: string;
                selector: string;
                color: string;
                webkitTextFillColor: string;
                backgroundImage: string;
            }> = [];

            for (const sheet of Array.from(document.styleSheets)) {
                let rules: CSSRuleList | null = null;
                try {
                    rules = sheet.cssRules;
                } catch {
                    continue;
                }

                for (const rule of Array.from(rules)) {
                    if (!(rule instanceof CSSStyleRule)) continue;
                    const selector = rule.selectorText || '';
                    if (!selector) continue;

                    const possiblyRelevant =
                        selector.includes('staff-modal-heading-fixed') ||
                        selector.includes('text-gradient') ||
                        selector.includes('heading-industrial') ||
                        selector.includes('subheading-industrial') ||
                        selector.includes('h2') ||
                        selector.includes('p');

                    if (!possiblyRelevant) continue;

                    const matchesAny = nodes.some((node) => {
                        try {
                            return node.matches(selector);
                        } catch {
                            return false;
                        }
                    });
                    if (!matchesAny) continue;

                    matchingRules.push({
                        stylesheet: sheet.href || 'inline',
                        selector,
                        color: rule.style.color || '',
                        webkitTextFillColor: rule.style.getPropertyValue('-webkit-text-fill-color'),
                        backgroundImage: rule.style.backgroundImage || '',
                    });
                }
            }

            return nodes.map((el, index) => {
                const cs = window.getComputedStyle(el);
                return {
                    index,
                    tag: el.tagName,
                    text: (el.textContent || '').slice(0, 120),
                    className: el.className,
                    inlineStyle: el.getAttribute('style') || '',
                    computed: {
                        color: cs.color,
                        webkitTextFillColor: cs.webkitTextFillColor,
                        backgroundImage: cs.backgroundImage,
                        backgroundClip: cs.backgroundClip,
                        webkitBackgroundClip: cs.webkitBackgroundClip,
                        textShadow: cs.textShadow,
                        opacity: cs.opacity,
                        filter: cs.filter,
                    },
                    parent: {
                        className: el.parentElement?.className || '',
                        computedColor: el.parentElement
                            ? window.getComputedStyle(el.parentElement).color
                            : '',
                    },
                    matchingRules,
                };
            });
        });

        // Print JSON so CLI output can be inspected directly.
        console.log(`STYLE_SNAPSHOT_${label}=${JSON.stringify(snapshot)}`);
    };

    await capture('T0');
    await page.waitForTimeout(120);
    await capture('T120');
    await page.waitForTimeout(400);
    await capture('T520');
    await page.waitForTimeout(1000);
    await capture('T1520');
});
