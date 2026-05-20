#!/usr/bin/env node
/**
 * Static inventory of URLs that commonly trigger GSC
 * "Duplicate without user-selected canonical" for AMC.
 *
 * Run: node scripts/audit-duplicate-canonicals.mjs
 * Optional SSR check: BASE_URL=http://127.0.0.1:3001 node scripts/audit-duplicate-canonicals.mjs --fetch
 */

const LOCALES = ['pl', 'en', 'de'];

/** Pairs where only the `canonical` path should return 200 with a self-referencing rel=canonical. */
const LOCALE_ALIAS_GROUPS = [
    {
        id: 'procedures-hub',
        canonicalByLocale: { pl: '/zabiegi', en: '/procedures', de: '/procedures' },
        aliasesByLocale: { pl: ['/procedures'], en: ['/zabiegi'], de: ['/zabiegi'] },
    },
    {
        id: 'news-hub',
        canonicalByLocale: { pl: '/aktualnosci', en: '/news', de: '/news' },
        aliasesByLocale: { pl: ['/news'], en: ['/aktualnosci'], de: ['/aktualnosci'] },
    },
    {
        id: 'team-hub',
        canonicalByLocale: { pl: '/zespol', en: '/team', de: '/team' },
        aliasesByLocale: { pl: ['/team'], en: ['/zespol'], de: ['/zespol'] },
    },
    {
        id: 'patients-hub',
        canonicalByLocale: { pl: '/dla-pacjentow', en: '/patients', de: '/patients' },
        aliasesByLocale: { pl: ['/patients'], en: ['/dla-pacjentow'], de: ['/dla-pacjentow'] },
    },
];

/** Legacy marketing aliases (should 301 + noindex metadata if ever rendered). */
const GLOBAL_ALIASES = [
    { alias: '/blog', targets: { pl: '/aktualnosci', en: '/news', de: '/news' } },
    { alias: '/contact', target: '/kontakt' },
    { alias: '/services', target: '/nasze-centrum' },
    { alias: '/konsultacje', target: '/konsultacja' },
];

function expand(locale, path) {
    return `/${locale}${path === '/' ? '' : path}`;
}

async function fetchCanonical(url) {
    const res = await fetch(url, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
        return { status: res.status, redirect: res.headers.get('location'), canonical: null };
    }
    const html = await res.text();
    const tag = html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i);
    const href = tag ? tag[0].match(/href=["']([^"']+)["']/i)?.[1] : null;
    return { status: res.status, redirect: null, canonical: href };
}

async function main() {
    const doFetch = process.argv.includes('--fetch');
    const base = (process.env.BASE_URL || 'https://artmedicalcenter.com').replace(/\/$/, '');

    const rows = [];

    for (const group of LOCALE_ALIAS_GROUPS) {
        for (const locale of LOCALES) {
            const canonicalPath = group.canonicalByLocale[locale];
            const aliases = group.aliasesByLocale[locale] || [];
            rows.push({
                group: group.id,
                locale,
                role: 'canonical',
                path: expand(locale, canonicalPath),
                expected: '200 + rel=canonical → self',
            });
            for (const alias of aliases) {
                rows.push({
                    group: group.id,
                    locale,
                    role: 'alias',
                    path: expand(locale, alias),
                    expected: '301 → canonical (no duplicate index)',
                });
            }
        }
    }

    for (const entry of GLOBAL_ALIASES) {
        for (const locale of LOCALES) {
            const target =
                typeof entry.targets === 'object'
                    ? entry.targets[locale]
                    : entry.target;
            rows.push({
                group: 'legacy-alias',
                locale,
                role: 'alias',
                path: expand(locale, entry.alias),
                expected: `301 → ${expand(locale, target)}`,
            });
        }
    }

    console.log('# Duplicate-without-canonical risk inventory\n');
    console.log('| Group | Locale | Role | Path | Expected |');
    console.log('| --- | --- | --- | --- | --- |');
    for (const row of rows) {
        console.log(
            `| ${row.group} | ${row.locale} | ${row.role} | ${row.path} | ${row.expected} |`
        );
    }

    if (!doFetch) {
        console.log('\nRun with `--fetch` and `BASE_URL` to verify live canonical tags.');
        return;
    }

    console.log('\n## Live fetch results\n');
    for (const row of rows) {
        const url = `${base}${row.path}`;
        const result = await fetchCanonical(url);
        console.log(
            JSON.stringify({
                path: row.path,
                expected: row.expected,
                ...result,
            })
        );
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
