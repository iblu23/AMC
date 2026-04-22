/**
 * One-off seeder for `page_seo_overrides`.
 *
 * Populates the table with the hardcoded title/description currently baked
 * into each pillar `page.tsx`. After running, the SEO Command Center shows
 * the live values as the starting point — admins can then edit them without
 * a deploy.
 *
 * Usage:
 *   tsx scripts/seed-page-seo-overrides.ts            # seed missing rows only
 *   tsx scripts/seed-page-seo-overrides.ts --force    # overwrite existing rows
 *
 * Safe to run multiple times. Existing rows are left alone unless `--force`.
 */
import { savePageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { listPageSeoOverrides } from '@/lib/pageSeoOverrides.server';
import type { PageSeoKey, PageSeoLocale } from '@/lib/pageSeoOverrides';

interface SeedRow {
    pageKey: PageSeoKey;
    locale: PageSeoLocale;
    titleTag: string;
    metaDescription: string;
}

/**
 * Minimal seed payload. Extend as needed — the seeder writes whatever it
 * receives. Values below match what is currently rendered by each page.
 */
const SEED_ROWS: SeedRow[] = [
    // ── Home ──
    {
        pageKey: 'home',
        locale: 'pl',
        titleTag: 'Art Medical Center AMC – Chirurgia plastyczna i medycyna estetyczna Szczecin',
        metaDescription:
            'Certyfikowana klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie. Rinoplastyka, powiększanie piersi, liposukcja i więcej. Obsługa pacjentów międzynarodowych.',
    },
    {
        pageKey: 'home',
        locale: 'en',
        titleTag:
            'Plastic Surgery Poland | Luxury Plastic Surgery Europe | Szczecin',
        metaDescription:
            'Board-certified plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Rhinoplasty, breast augmentation, liposuction, and more. International patients welcome.',
    },
    {
        pageKey: 'home',
        locale: 'de',
        titleTag:
            'Schönheitschirurgie Polen | Ästhetische Medizin Szczecin | AMC',
        metaDescription:
            'Zertifizierte Klinik für plastische Chirurgie und ästhetische Medizin in Szczecin, Polen. Nasenkorrektur, Brustvergrößerung, Liposuktion. Deutsche Patienten willkommen.',
    },
    // ── Kontakt ──
    {
        pageKey: 'kontakt',
        locale: 'pl',
        titleTag: 'Kontakt – Art Medical Center Szczecin',
        metaDescription:
            'Skontaktuj się z Art Medical Center w Szczecinie. Umów konsultację online lub na miejscu. Międzynarodowa obsługa pacjentów PL/EN/DE.',
    },
    {
        pageKey: 'kontakt',
        locale: 'en',
        titleTag: 'Contact – Art Medical Center Szczecin',
        metaDescription:
            'Contact Art Medical Center in Szczecin. Book an online or in-person consultation. International patient care in PL/EN/DE.',
    },
    {
        pageKey: 'kontakt',
        locale: 'de',
        titleTag: 'Kontakt – Art Medical Center Szczecin',
        metaDescription:
            'Kontaktieren Sie das Art Medical Center in Szczecin. Buchen Sie eine Online- oder Vor-Ort-Beratung. Internationale Betreuung in PL/EN/DE.',
    },
    // ── Zespół ──
    {
        pageKey: 'zespol',
        locale: 'pl',
        titleTag: 'Zespół – Specjaliści AMC Szczecin',
        metaDescription:
            'Poznaj zespół Art Medical Center: certyfikowani chirurdzy plastyczni i lekarze medycyny estetycznej w Szczecinie.',
    },
    {
        pageKey: 'zespol',
        locale: 'en',
        titleTag: 'Team – AMC Specialists Szczecin',
        metaDescription:
            'Meet the Art Medical Center team: board-certified plastic surgeons and aesthetic medicine doctors in Szczecin, Poland.',
    },
    {
        pageKey: 'zespol',
        locale: 'de',
        titleTag: 'Team – AMC-Spezialisten Szczecin',
        metaDescription:
            'Lernen Sie das Team des Art Medical Center kennen: zertifizierte plastische Chirurgen und Ärzte der ästhetischen Medizin.',
    },
];

async function main() {
    const force = process.argv.includes('--force');
    const existing = await listPageSeoOverrides();
    const existingKey = new Set(existing.map((r) => `${r.pageKey}::${r.locale}`));

    let inserted = 0;
    let skipped = 0;
    for (const row of SEED_ROWS) {
        const key = `${row.pageKey}::${row.locale}`;
        if (!force && existingKey.has(key)) {
            skipped += 1;
            continue;
        }
        await savePageSeoOverride(row.pageKey, row.locale, row);
        inserted += 1;
    }

    console.log(`[seed-page-seo-overrides] inserted=${inserted} skipped=${skipped} force=${force}`);
}

main().catch((err) => {
    console.error('[seed-page-seo-overrides] failed', err);
    process.exit(1);
});
