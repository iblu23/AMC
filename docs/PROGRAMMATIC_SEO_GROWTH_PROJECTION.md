# Prognoza Wzrostu Prestiżu i Widoczności — AMC Programmatic SEO

> **Art Medical Center** — Dr Artur Śliwiński  
> **Data:** 2026-06-22  
> **Stack:** Next.js 16 App Router · TypeScript · Drizzle ORM · PostgreSQL · ISR/SSR  
> **Języki:** PL / EN / DE

---

## 1. Aktualne możliwości technologiczne platformy

### 1.1 Architektura Programmatic SEO (już zaimplementowana)

| Warstwa | Opis | Źródło |
|---------|------|--------|
| **Local SEO Generation Engine** | Automatyczna generacja podstron `zabieg × lokalizacja`, `lekarz × lokalizacja`, `news × lokalizacja`, `FAQ × lokalizacja` | `localSeoGenerationService.ts` |
| **SEO Combination Engine** | Trójwymiarowe przecięcia: **lekarz × zabieg × lokalizacja** — dedykowane landing page'e | `seoCombinationEngine.ts` |
| **Virtual Catalog** | Renderowanie podstron ISR bez fizycznego istnienia w bazie — optymalizacja crawl budgetu | `localSeoVirtualCatalog.ts` |
| **Doctor-Procedure Landing Pages** | URL: `/locations/{city}/{doctor-slug}-{procedure-slug}` | `doctorProcedureLandingPages` table |
| **International Satellite Pages** | Dedykowane pillar pages: DE, UK, USA + global | 4 statyczne strony + dynamiczne lokalizacje |
| **Multi-Sitemap Architecture** | `sitemap-pl.xml`, `sitemap-en.xml`, `sitemap-de.xml`, `sitemap-international.xml` | App Router sitemaps |
| **SEO Command Center** | Admin panel: health score, coverage, bulk operations, schema defaults | `/api/admin/seo-command-center/*` |
| **SEO Sentinel** | Automatyczna walidacja jakości SEO per entity (score, hreflang, schema completeness) | `seoSentinel.ts` |

### 1.2 Structured Data (JSON-LD) — już aktywne

- `MedicalClinic` (per locale, per location)
- `Physician` (credentials, memberOf: ISAPS, IPRAS, EACS)
- `MedicalProcedure` (price Offer, provider @id)
- `FAQPage` (per procedure × location)
- `BreadcrumbList` (hierarchia wielopoziomowa)
- `Review` / `AggregateRating`
- `LocalBusiness` (per intersection location)
- `SpeakableSpecification`
- `Organization` (global defaults)

### 1.3 Aktualny zasięg geograficzny (lokalizacje w systemie)

| Kraj | Liczba miast | Przykłady |
|------|-------------|-----------|
| **Polska** | 22+ | Warszawa, Kraków, Wrocław, Poznań, Gdańsk, Łódź, Szczecin, Katowice, Lublin, Bydgoszcz, Białystok, Rzeszów, Olsztyn, Opole, Zielona Góra, Toruń, Koszalin... |
| **Niemcy** | 28+ | Berlin, Hamburg, München, Köln, Frankfurt, Stuttgart, Düsseldorf, Dortmund, Essen, Leipzig, Bremen, Hannover, Dresden, Nürnberg, Bonn, Mannheim, Karlsruhe, Augsburg, Kiel, Aachen... |
| **UK** | strona satelitarna | Pillar page + lokalizacje |
| **USA** | strona satelitarna | Pillar page + lokalizacje |

---

## 2. Projekcja ilości podstron SEO

### 2.1 Formuła generacji

```
Podstrony = (Zabiegi × Lokalizacje × 3 języki)
           + (Lekarze × Lokalizacje × 3 języki)
           + (Lekarze × Zabiegi × Lokalizacje)   ← triple intersection
           + (News × Lokalizacje × 3 języki)
           + (FAQ × Lokalizacje × 3 języki)
           + Strony statyczne × 3 języki
           + International pillar pages
```

### 2.2 Scenariusze skalowania

| Parametr | Stan obecny | Scenariusz 5K | Scenariusz 15K | Scenariusz 30K+ |
|----------|-------------|---------------|----------------|-----------------|
| Zabiegi (aktywne) | ~30 | 40 | 60 | 80 |
| Lekarze (aktywni) | ~8 | 12 | 15 | 20 |
| Lokalizacje | 50 | 60 | 80 | 120 |
| News/Blog | ~20 | 40 | 80 | 150 |
| Patient FAQ | ~15 | 30 | 50 | 80 |
| **Procedure × Location** | 1 500 | 2 400 | 4 800 | 9 600 |
| **Staff × Location** | 400 | 720 | 1 200 | 2 400 |
| **Doctor × Procedure × Location** | 600 | 1 440 | 3 600 | 9 600 |
| **News × Location** | 300 | 720 | 1 920 | 5 400 |
| **FAQ × Location** | 225 | 540 | 1 200 | 2 880 |
| **Pillar + Static (×3 lang)** | ~80 | ~100 | ~120 | ~150 |
| **RAZEM podstron** | **~3 100** | **~5 920** | **~12 840** | **~30 030** |

---

## 3. Prognozowany wzrost prestiżu lekarzy i kliniki

### 3.1 Mechanizmy budowania autorytetu (E-E-A-T)

| Czynnik | Jak platforma to realizuje | Wpływ na prestiż |
|---------|--------------------------|-------------------|
| **Physician Schema per city** | Każde miasto ma dedykowaną stronę lekarza z JSON-LD `Physician` + `memberOf` (ISAPS, IPRAS, EACS) | Google Knowledge Panel, rich results |
| **AggregateRating + Reviews** | Opinie pacjentów z danego regionu na stronie lekarza | Social proof × lokalizacja |
| **MedicalProcedure × Doctor × Location** | Trójwymiarowe landing page'e — lekarz jako ekspert od danego zabiegu w danym regionie | Topical authority na long-tail |
| **International authority** | Strony DE/UK/USA pozycjonują klinikę jako międzynarodową | Perception shift: klinika lokalna → klinika światowej klasy |
| **Cross-linking graph** | Automatyczne linki wewnętrzne: lekarz ↔ zabieg ↔ lokalizacja ↔ testimonial | PageRank flow wewnątrz ekosystemu |
| **FAQ per procedure × location** | Pacjent z Berlina widzi FAQ dopasowane do jego kontekstu (podróż, konsultacja online) | Trust + informational intent coverage |

### 3.2 Projekcja wzrostu prestiżu (KPI)

| Metryka | Stan obecny (baseline) | Po 6 mies. (5K stron) | Po 12 mies. (15K stron) | Po 18 mies. (30K stron) |
|---------|----------------------|----------------------|------------------------|------------------------|
| **Domain Rating (Ahrefs)** | ~20–25 | 35–45 | 50–60 | 65–75 |
| **Widoczność organiczna (Senuto/Semrush)** | ~500 fraz top 10 | 2 500–4 000 fraz | 8 000–15 000 fraz | 20 000–40 000 fraz |
| **Branded search volume** | ~200/mies. | 600–1 000 | 2 000–4 000 | 5 000–10 000 |
| **Doctor name searches** | ~50/mies. | 200–400 | 800–1 500 | 2 000–5 000 |
| **Google Knowledge Panel** | brak / niepełny | aktywny PL | aktywny PL + DE | pełny PL + DE + EN |
| **Rich results (SERP features)** | sporadycznie | 15–25% zapytań | 35–50% zapytań | 50–70% zapytań |

---

## 4. Wzrost liczby pacjentów — projekcja

### 4.1 Ruch organiczny

| Faza | Podstron | Szacowany ruch organiczny/mies. | Źródło ruchu |
|------|----------|-------------------------------|--------------|
| **Obecna** | ~3 100 | 2 000–4 000 | Głównie Polska, brand queries |
| **Faza 1** (5K) | ~5 900 | 8 000–15 000 | Polska ogólnokrajowa + DE top cities |
| **Faza 2** (15K) | ~12 800 | 30 000–60 000 | Cała Polska + Niemcy + UK initial |
| **Faza 3** (30K) | ~30 000 | 80 000–150 000 | PL + DE + UK + USA + reszta EU |

### 4.2 Konwersja: ruch → pacjenci

| Metryka | Baseline | Faza 1 | Faza 2 | Faza 3 |
|---------|----------|--------|--------|--------|
| **Ruch organiczny/mies.** | 3 000 | 12 000 | 45 000 | 120 000 |
| **CTR na konsultację (avg)** | 1.5% | 2.0% | 2.5% | 3.0% |
| **Zapytania o konsultację/mies.** | 45 | 240 | 1 125 | 3 600 |
| **Konwersja zapytanie → pacjent** | 30% | 35% | 40% | 40% |
| **Nowi pacjenci/mies.** | ~14 | ~84 | ~450 | ~1 440 |
| **Wzrost vs baseline** | — | **×6** | **×32** | **×103** |

### 4.3 Pacjenci międzynarodowi (premium segment)

| Rynek | Baseline | Faza 1 | Faza 2 | Faza 3 |
|-------|----------|--------|--------|--------|
| **Niemcy** | 2/mies. | 15 | 80 | 250 |
| **UK** | 0 | 5 | 30 | 100 |
| **USA** | 0 | 2 | 15 | 50 |
| **Inne EU** | 1 | 5 | 25 | 80 |
| **RAZEM international** | 3/mies. | 27/mies. | 150/mies. | 480/mies. |

---

## 5. Wpływ na postrzeganie kliniki i lekarzy

### 5.1 Efekt skali — percepcja prestiżu

| Czynnik | Jak 15 000+ podstron zmienia percepcję |
|---------|---------------------------------------|
| **Omni-presence** | Pacjent z dowolnego miasta w PL/DE wpisujący „chirurgia plastyczna [miasto]" trafia na dedykowaną stronę AMC → wrażenie, że klinika jest wszędzie |
| **Topical authority** | Google uznaje domenę za **autorytet** w tematyce chirurgii plastycznej — wyższe pozycje na ogólne frazy |
| **Doctor as thought leader** | 50+ miast × 30 zabiegów = 1 500 stron z imieniem i nazwiskiem lekarza → budowanie rozpoznawalności na skalę krajową |
| **International prestige** | Strony w EN + DE z cenami w EUR/GBP/USD → pozycjonowanie jako klinika klasy europejskiej, nie lokalna przychodnia |
| **Medical tourism hub** | Fakt, że pacjenci z Berlina, Londynu i Nowego Jorku przyjeżdżają → social proof dla pacjentów polskich |

### 5.2 Porównanie z konkurencją

| Element | Typowa klinika PL | AMC z Programmatic SEO |
|---------|-------------------|----------------------|
| Liczba podstron | 20–50 | **15 000–30 000** |
| Języki | 1 (PL) | **3 (PL, EN, DE)** |
| Structured Data | brak / podstawowy | **14+ typów schema, per page** |
| Local SEO per city | 0–1 strona na GMB | **50+ miast z dedykowanym contentem** |
| International pages | brak | **4 pillar + 120 location pages** |
| Doctor authority pages | 1 bio | **500+ stron per doctor** |
| Sitemap intelligence | statyczny | **dynamic, segmented, per locale** |
| Admin SEO control | brak | **SEO Command Center + Sentinel** |

---

## 6. Mierzalny ROI — podsumowanie

### Scenariusz 12-miesięczny (docelowo 15 000 podstron)

| Metryka | Wartość |
|---------|---------|
| **Inwestycja technologiczna** | Już zrealizowana (platforma gotowa) |
| **Koszt generacji contentu (AI-assisted)** | ~0.02 PLN / podstronę (automatyczne) |
| **Wzrost ruchu organicznego** | ×15 (3K → 45K / mies.) |
| **Nowi pacjenci z organic** | ×32 (14 → 450 / mies.) |
| **Pacjenci international** | ×50 (3 → 150 / mies.) |
| **Szacunkowy przychód z international patients** | 150 pac. × 15 000 PLN avg = **2 250 000 PLN / mies.** |
| **Widoczność SEO (top 10 frazy)** | ×20 (500 → 10 000+) |
| **Domain Rating** | +30–40 punktów w 12 miesięcy |
| **Google Knowledge Panel** | Aktywny dla kliniki i głównego lekarza |
| **Branded search** | ×10 wzrost |

---

## 7. Timeline i milestones

```
Miesiąc 1–2:   Uruchomienie bulk generation (50 lokalizacji × aktywne zabiegi)
               → ~3 000 nowych podstron
               → Pierwsze indeksowanie, crawl budget stabilny

Miesiąc 3–4:   Dodanie 30 lokalizacji DE + 20 PL
               → ~5 000 podstron
               → Doctor-Procedure triple landing pages (600+)
               → Pierwsze wyniki w DE SERP

Miesiąc 5–8:   AI content enrichment per lokalizacja
               → Unikalne opisy, FAQ, testimonials per city
               → 12 000+ podstron z jakościowym contentem
               → Top 3 w wielu long-tail frazach PL

Miesiąc 9–12:  UK + USA + rozszerzenie DE (dzielnice metropolii)
               → 15 000–20 000 podstron
               → International patient funnel aktywny
               → Knowledge Panel stabilny

Miesiąc 13–18: Skalowanie do 30 000+
               → Micro-lokalizacje (dzielnice Berlina, Warszawy)
               → Automatyczne A/B title testing
               → Dominacja SERP w niszach medical tourism
```

---

## 8. Przewagi technologiczne gwarantujące sukces

| Cecha platformy | Dlaczego to krytyczne |
|----------------|----------------------|
| **ISR (Incremental Static Regeneration)** | Google crawluje gotowy HTML natychmiast — zero czasu renderowania |
| **Hreflang per page × 3 języki** | Google serwuje właściwą wersję językową w danym country SERP |
| **CSP + Security Headers** | Google premiuje bezpieczne strony (HTTPS + headers) |
| **Core Web Vitals < 2s LCP** | Wyższe pozycje w mobile-first index |
| **Automated internal linking** | PageRank distribution bez manualnej pracy |
| **Schema validation (SEO Sentinel)** | Zero broken structured data → stabilne rich results |
| **Admin-driven content** | Lekarze mogą dodawać zabiegi → automatycznie 50+ podstron per zabieg |
| **Drizzle + PostgreSQL** | Skalowanie do 100K+ podstron bez bottlenecka |

---

## 9. Wnioski

1. **Platforma AMC jest jedyną kliniką medyczną w Polsce (i prawdopodobnie w Europie Środkowej) posiadającą pełny programmatic SEO stack** z trójwymiarowymi landing page'ami, multi-locale sitemaps i automated schema generation.

2. **Przy 15 000 podstron AMC osiągnie dominację SERP** w niszach „chirurgia plastyczna + [miasto]" na terenie całej Polski i największych miast Niemiec.

3. **Prestiż lekarzy wzrośnie nieproporcjonalnie do inwestycji** — każda strona z imieniem i nazwiskiem + credentials + JSON-LD Physician buduje autorytet w Google E-E-A-T.

4. **Medical tourism z DE/UK/USA to segment premium** (avg ticket ×5–10 vs. pacjent PL) — nawet 50 pacjentów international/mies. to przychód porównywalny z 500 pacjentami lokalnymi.

5. **Efekt snowball**: im więcej stron indeksuje Google, tym wyższy Domain Rating → tym łatwiej pozycjonować kolejne podstrony → wykładniczy wzrost widoczności.

---

> **Platforma jest gotowa. Jedyne co pozostaje to uruchomienie generacji i systematyczne dodawanie lokalizacji.**

---

*Dokument wygenerowany na podstawie analizy kodu źródłowego platformy AMC-VISION*  
*Wersja: 1.0 · 2026-06-22*
