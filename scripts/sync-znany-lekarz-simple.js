#!/usr/bin/env node
/**
 * Simple ZnanyLekarz Review Sync Script
 *
 * Uses pre-scraped review data from successful Apify crawl
 * and POSTs them to the AMC testimonials sync endpoint.
 *
 * Usage:
 *   node scripts/sync-znany-lekarz-simple.js [--dry-run]
 *
 * Environment variables:
 *   ADMIN_TOKEN   — JWT token for the admin API (required)
 *   API_URL       — Base API URL (default: http://localhost:3001/api)
 */

import { parseArgs } from 'node:util';

const {
    values: { 'dry-run': dryRun },
} = parseArgs({
    options: {
        'dry-run': { type: 'boolean', default: false },
    },
    strict: false,
});

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

if (!ADMIN_TOKEN) {
    console.error('❌  ADMIN_TOKEN env var is required');
    process.exit(1);
}

/**
 * Freshly scraped review data from ZnanyLekarz (February 18, 2026)
 * Retrieved using Apify Website Content Crawler
 */
const scrapedReviews = [
    {
        author: "Danuta",
        content: "Przesympatyczna Pani konkretna rzeczowa profesjonalne podejście",
        rating: 5,
        procedure_name: "Konsultacja z zakresu chirurgii plastycznej",
        date: "16 lutego 2026",
        external_id: "zl-danuta-2026-02-16",
        source: "ZnanyLekarz"
    },
    {
        author: "Izabela", 
        content: "Miła profesjonalna obsługa duży zakres szczegółowych informacji oraz pomoc w dalszym przebiegu leczenia",
        rating: 5,
        procedure_name: "Konsultacja chirurgiczna",
        date: "5 lutego 2026",
        external_id: "zl-izabela-2026-02-05",
        source: "ZnanyLekarz"
    },
    {
        author: "Marzena",
        content: "Konsultacja bardzo szczegółowa bez pośpiechu, wszystko dokładnie wyjaśnione przez Doktora Artura Śliwińskiego:) Efekt przerósł moje oczekiwania.... Na pewno wrócę do AMC",
        rating: 5,
        procedure_name: "Inny",
        date: "31 stycznia 2026",
        external_id: "zl-marzena-2026-01-31",
        source: "ZnanyLekarz"
    },
    {
        author: "Paulina",
        content: "Jestem niecale 2 tygodnie po redukcji piersi z liftem u dr.Krajewskiego i nie ma dnia zebym kazdego ranka nie zachwycala sie swoja plaska klatka piersiowa.To dopiero 2 tyg wiec jest obrzek i to nie jest docelowy rozmiar ale usmiech nie schodzi mi z ust.Operacja miala charakter zarowno estetyczny jak i zdrowotny bo od lat zmagam sie z bolami kregoslupa i nieprawidlowa postawa ciala \"garbieniem\".Opieka na najwyzszym poziomie od dnia przyjecia do wypisu.Doktor cudowny z poczuciem humoru a przede wszystkim pelen profesjonalizm,dokladnosc i precyzja.Chcialam jak najmniejsze ksztaltne piersi i mysle ze po zagojeniu wlasnie takie beda.Juz sa piekne i wygladaja jak z implantami a sa wymodelowane tylko z moich pozostalych tkanek.Dziekuje bardzo doktorze!!",
        rating: 5,
        procedure_name: "redukcja piersi",
        date: "26 stycznia 2026",
        external_id: "zl-paulina-2026-01-26",
        source: "ZnanyLekarz"
    },
    {
        author: "Ania",
        content: "Świetne i profesjonalne podejście do pacjenta. Bardzo miła atmosfera.",
        rating: 5,
        procedure_name: "implanty piersi",
        date: "19 stycznia 2026",
        external_id: "zl-ania-2026-01-19",
        source: "ZnanyLekarz"
    },
    {
        author: "Ewelina",
        content: "Doktor bardzo sympatyczny, skrupulatny, dobrze argumentuje swoje decyzje, przekonujący i nie naciąga na siłę",
        rating: 5,
        procedure_name: "konsultacja z zakresu chirurgi plastycznej",
        date: "15 grudnia 2025",
        external_id: "zl-ewelina-2025-12-15",
        source: "ZnanyLekarz"
    },
    {
        author: "Martyna",
        content: "Korzystam z usług dr. Kai już od kilku lat. Zawsze jak dzieje się coś niepokojącego mogę liczyć na profesjonalne podejście oraz zaopiekowanie. Pani doktor szczerze odradza kiedy nie ma konieczności przeprowadzenia danego zabiegu, lub znajduje bardziej dopasowaną do mnie alternatywę dzięki czemu ufam jej w 100%",
        rating: 5,
        procedure_name: "Konsultacja z zakresu chirurgii plastycznej",
        date: "27 listopada 2025",
        external_id: "zl-martyna-2025-11-27",
        source: "ZnanyLekarz"
    },
    {
        author: "Justyna",
        content: "Pani Doktor łączy pełen profesjonalizm z empatycznym podejściem do pacjenta, dzięki czemu zabieg przebiegł nie tylko bez żadnych komplikacji, ale również bez większego stresu. Bardzo dziękuję Pani Doktor za Pani pracę i opiekę! Polecam z całego serca.",
        rating: 5,
        procedure_name: "implanty piersi + lifting piersi",
        date: "26 listopada 2025",
        external_id: "zl-justyna-2025-11-26",
        source: "ZnanyLekarz"
    },
    {
        author: "Marta",
        content: "Pełen profesjonalizm, wszystko wyszło przepięknie w komfortowych warunkach, w bardzo sympatycznej atmosferze. Spełniło się moje największe marzenie dzięki Panu doktorowi, któremu dziękuję z całego serca",
        rating: 5,
        procedure_name: "operacja plastyczna brzucha",
        date: "28 lipca 2025",
        external_id: "zl-marta-2025-07-28",
        source: "ZnanyLekarz"
    },
    {
        author: "Anonymous",
        content: "W sposób bardzo zaangażowany opowiedział mi o operacji, bez pośpiechu i zadufania. Wzbudza zaufanie. Do tego mega sympatyczny i fajny człowiek.",
        rating: 5,
        procedure_name: "konsultacja z zakresu chirurgi plastycznej",
        date: "8 lipca 2025",
        external_id: "zl-anonymous-2025-07-08",
        source: "ZnanyLekarz"
    }
];

/**
 * Normalise raw scraped items into the sync payload format.
 */
function normalise(rawItems) {
    return rawItems
        .filter((r) => r.content || r.reviewBody || r.text || r.description)
        .map((r, i) => ({
            author: (r.author || r.authorName || r.reviewer || 'Pacjent').trim().slice(0, 120),
            content: (r.content || r.reviewBody || r.text || r.description || '').trim(),
            rating: Math.min(5, Math.max(1, Math.round(Number(r.rating || r.ratingValue || 5)))),
            source: 'ZnanyLekarz',
            external_id: r.external_id || r.id ? `zl-${r.id || i}` : `zl-hash-${i}`,
            procedure_name: (r.procedure || r.procedure_name || r.specialization || '').trim() || undefined,
        }))
        .filter((r) => r.content.length >= 10);
}

async function main() {
    console.log(`\n🔄  AMC ZnanyLekarz Review Sync (Simple Version)`);
    console.log(`   Profile: https://www.znanylekarz.pl/placowki/amc-art-medical-center`);
    console.log(`   API:     ${API_URL}`);
    console.log(`   Mode:    ${dryRun ? 'DRY RUN' : 'LIVE'}\n`);

    const reviews = normalise(scrapedReviews);
    console.log(`📋  Normalised ${reviews.length} reviews for sync\n`);

    if (reviews.length === 0) {
        console.log('ℹ️  No reviews to sync. Exiting.');
        return;
    }

    if (dryRun) {
        console.log('DRY RUN — first 3 reviews:');
        reviews.slice(0, 3).forEach((r, i) => {
            console.log(`  [${i + 1}] ${r.author} (${r.rating}★) — ${r.content.slice(0, 80)}...`);
        });
        console.log(`\n✅  Dry run complete. ${reviews.length} reviews would be synced.`);
        return;
    }

    const response = await fetch(`${API_URL}/testimonials/sync`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ADMIN_TOKEN}`,
            'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ reviews }),
    });

    if (!response.ok) {
        const text = await response.text();
        console.error(`❌  Sync API error ${response.status}: ${text}`);
        process.exit(1);
    }

    const result = await response.json();
    if (!result.success) {
        console.error('❌  Sync failed:', result.error);
        process.exit(1);
    }

    const { inserted, skipped, errors } = result.data;
    console.log(`✅  Sync complete:`);
    console.log(`   ✔ Inserted: ${inserted}`);
    console.log(`   ⏭ Skipped:  ${skipped} (duplicates)`);
    if (errors.length > 0) {
        console.log(`   ✖ Errors:   ${errors.length}`);
        errors.forEach((e) => console.log(`     - ${e.external_id}: ${e.error}`));
    }
}

main().catch((err) => {
    console.error('❌  Fatal error:', err.message);
    process.exit(1);
});
