# Biznesplan — Aplikacja medyczna (kliencka strona dla klinik)

Właściciel: Piotr Śliwiński
Data: 2026-06-06

## 1. Streszczenie wykonawcze

Krótki opis: Aplikacja/serwis internetowy skierowany do klinik medycznych (B2B), dostarczający responsywną stronę marketingową z panelem administracyjnym, zaawansowanym modułem zarządzania cennikiem (SSE), modułem rezerwacji konsultacji oraz integracją operacyjną (monitoring, audit, role/RBAC). Produkt oparty jest na kodzie źródłowym projektu "AMC" (Next.js, serwisy Node, Drizzle ORM, agent‑platform). Aplikacja nie przetwarza danych pacjentów ani nie jest wyrobem medycznym w swoim podstawowym kształcie — jest platformą dla klinik oferujących usługi.

Cel biznesplanu: przygotowanie oferty wdrożeniowej i operacyjnej na rynek polski, ze szczególnym uwzględnieniem regionu Szczecina i woj. zachodniopomorskiego, włączając analizę funkcjonalności aplikacji, SWOT, konkurencję lokalną, strategię wejścia na rynek, model przychodowy, grupy docelowe oraz proponowane ceny wdrożenia i opieki IT.

## 2. Analiza funkcjonalności aplikacji (wyniki przeglądu kodu)

- Stack techniczny: Next.js (App Router), React 19, TypeScript, Drizzle ORM, PostgreSQL, SSE (EventSource), agent‑platform (wewnętrzne narzędzia AI), integracje z AWS S3, observability (OpenTelemetry/Sentry), testy (Vitest/Playwright).
- Główne funkcje wykryte w kodzie:
  - Publiczne strony marketingowe i procedury (treści, SEO, i18n).
  - Zaawansowany moduł zarządzania cennikiem: price management, price list orchestrator, dodatkowe koszty, eksporty, rollouts, SSE dla dynamicznej aktualizacji cennika (`usePriceListSSE`).
  - Rezerwacje konsultacji (formularz + zapis do bazy, walidacja, rate‑limit).
  - Panel administracyjny z autoryzacją, admin RBAC, 2FA, sesjami, user management.
  - Agent/AI platform (wewnętrzne sub‑agenty, orkiestrator) — użyte do automatyzacji i copy/SEO/obsługi treści.
  - Narzędzia operacyjne: observability, performance gates, rollout/rollback dla cennika.

## 3. Unikalne cechy i przewagi technologiczne

- Real‑time cennik (SSE) — redukuje rozbieżności cenowe między backendem i serwisami klienckimi.
- Zaawansowany price manager z audit logami i możliwością rolloutu (przydatne klinikom z wieloma placówkami).
- Modularna architektura Next.js + serwisy API (łatwe dostosowanie i deployment per‑client).
- Agent‑platform (w repo): możliwość automatyzacji treści SEO, FAQ, oraz integracyjne narzędzia (przyspiesza wdrożenie marketingu kliniki).
- Silne praktyki DevOps/QA: testy E2E, lighthouserc, perf gates — ułatwiają dostarczenie produktu spełniającego standardy wydajności.

## 4. Rynek docelowy — Szczecin i woj. zachodniopomorskie (kluczowe wnioski)

- Populacja: Szczecin ~387k; województwo ~1.62M (2024). Trend starzenia: rosnący udział 65+.
- Potencjalne potrzeby: dostęp do specjalistów, krótkie terminy, opieka przewlekła, usługi senioralne, szybka informacja o cenach i dostępności.
- Uwarunkowania ekonomiczne: region o zróżnicowanej strukturze dochodów; wysoka sezonowość w niektórych powiatach (turystyka) — warto rozważyć modele cenowe dostosowane do lokalnych możliwości płatniczych.
- Partnerzy lokalni: Pomorski Uniwersytet Medyczny (PUM) w Szczecinie, Wojewódzkie szpitale kliniczne, Urząd Marszałkowski WZP, prywatne sieci (Lux Med, Medicover, Scanmed) mające placówki w regionie.

Źródła: GUS / BDL, NFZ, Urząd Marszałkowski WZP, lokalne raporty (dokumentacja projektu dostępna przy audycie kodu).

## 5. Analiza konkurencji (lokalna — Szczecin / region)

- Główni gracze krajowi z obecnością lokalną: Lux Med, Medicover, Scanmed — oferują kompleksowe rozwiązania (abonamenty, rejestracje, telekonsultacje).
- Lokalne kliniki i prywatne przychodnie: konkurencja w zakresie stron marketingowych i bookingów; wiele podmiotów korzysta z gotowych systemów rezerwacji i CRM.
- Przewaga naszej oferty: gotowy produkt B2B z zaawansowanym zarządzaniem cennikiem, możliwością centralnego zarządzania multi‑placówek i szybką integracją treści SEO dzięki agent‑platform.

## 6. Analiza SWOT

- Siły (S):
  - Gotowy technologicznie produkt (Next.js + price orchestration + SSE).
  - Funkcje admin/RBAC i compliance-ready (audit, GDPR retention w repozytorium).
  - Możliwość szybkiego MVP dla kliniki (landing + booking + cennik).
- Słabości (W):
  - Brak wbudowanej integracji wideokonsultacji (video) i brak gotowych integracji e‑recepty.
  - Wymagania prawne przy wdrożeniach medycznych (MDR/CE jeśli dodane funkcje będą medyczne).
- Szanse (O):
  - Rosnące zapotrzebowanie na telemedycynę i rozwiązania dla seniorów.
  - Możliwość partnerstw B2B z lokalnymi sieciami i pracodawcami (benefity medyczne).
- Zagrożenia (T):
  - Silna konkurencja komercyjna (ogólnopolskie sieci z większym budżetem marketingowym).
  - Ryzyko regulacyjne jeśli oferta rozrośnie się do funkcji diagnostycznych.

## 7. Strategia wejścia na rynek (Szczecin)

1. Produkt pilot: zaoferować szybką konfigurację strony „white‑label” dla 3‑5 klinik w Szczecinie jako pilotaż (landing, cennik, booking, admin). Priorytet: kliniki z procedurami o wysokich marżach i potrzebą dynamicznego zarządzania cenami.
2. Kanały sprzedaży: bezpośrednie sprzedaże B2B (sprzedaż osobista), współpraca z lokalnymi partnerami (PUM, Urząd Miasta), marketing branżowy (konferencje medyczne, LinkedIn).
3. Model pilotażu: 3‑miesięczny okres wdrożenia i testów, niska opłata startowa promocyjna + miesięczny abonament.
4. Materiały wspierające: szybkie przygotowanie treści SEO/FAQ przez agent‑platform (oszczędność czasu dla kliniki).

## 8. Model biznesowy i ceny (propozycja)

Proponowany model: B2B: jednorazowa opłata wdrożeniowa + opłata za każdą dodatkową podstronę / sekcję + miesięczna opieka IT (hosting, aktualizacje, backupy, SLA). Wszystkie kwoty w PLN.

Propozycje cen (orientacyjne, netto):

- Pakiet podstawowy (Landing + 5 podstron + booking + cennik podstawowy + admin):
  - Opłata wdrożeniowa: 18 000 PLN
  - Wliczone podstrony: 5
  - Czas wdrożenia: 3–4 tygodnie (konfiguracja i szkolenie)
- Dodatkowa podstrona (content page, procedura, lekarz, FAQ): 800 PLN / strona
- Opcjonalne integracje (wideokonsultacje / bramka płatności / integracja z istniejącym HIS): wycena indywidualna (od 3 000 PLN do 20 000+ w zależności od zakresu)
- Migracja danych (jeśli potrzebna): od 1 500 PLN (proste) do 8 000+ PLN (większe katalogi procedur/pacjentów — ale obecnie brak danych pacjentów)

Opieka IT (SLA) — miesięcznie (netto):
- Basic (hosting + backups + security updates): 600 PLN / miesiąc (SLA czas reakcji 48h)
- Standard (Basic + monitoring + minor changes up to 2h / msc + 24h response): 1 400 PLN / miesiąc
- Premium (Standard + priority support 4h SLA + monthly analytics/report + release management): 4 500 PLN / miesiąc

Propozycja modelu fakturowania: 50% przed rozpoczęciem wdrożenia, 40% po akceptacji UAT, 10% po 30 dniach od produkcji; opieka IT płatna cyklicznie.

## 9. Grupy docelowe (segmentacja)

- Małe i średnie kliniki prywatne w Szczecinie (1–3 placówki) — potrzebują szybkiego marketingu + prostego systemu booking.
- Sieci klinik regionu (multi‑site) — potrzebują centralnego zarządzania cennikiem i rolloutów.
- Kliniki specjalistyczne (onkologia, chirurgia estetyczna) — procedury o wysokiej wartości, ważna prezentacja treści i cennik.
- Programy pracownicze i korporacje (B2B) — pracodawcy szukający benefitów medycznych.

## 10. Plan finansowy i prognoza (3 lata) — scenariusz uproszczony

Założenia: roczny wzrost klientów 25% po roku 1 (skalowanie sprzedaży B2B), średnia wartość kontraktu wdrożeniowego (po rabatach) = 15 000 PLN, średni MRR opieki = 1 200 PLN.

- Rok 1 (pilotaż): 6 klientów pilotażowych → przychód wdrożenia ≈ 90 000 PLN, MRR ≈ 7 200 PLN
- Rok 2: 24 klientów → wdrożenie amortyzowane z nowymi wdrożeniami przychód ≈ 360 000 PLN + MRR ≈ 28 800 PLN
- Rok 3: 60 klientów → przychód wdrożeniowy ≈ 900 000 PLN + MRR ≈ 72 000 PLN

## 11. Harmonogram wdrożenia dla pojedynczej kliniki (przykład)

1. Dzień 0–7: analiza wymagań, przygotowanie treści, podpisanie umowy
2. Tydzień 2–4: konfiguracja środowiska, import cennika, szkolenie administracyjne
3. Tydzień 5: UAT, poprawki
4. Dzień 30: produkcja, monitoring i przekazanie SLA

## 12. Ryzyka i działania zapobiegawcze

- Regulacyjne (MDR/CE) — jeśli dodawane funkcje zaczną pełnić funkcje medyczne, przeprowadzić klasyfikację MD i konsultację prawną.
- Bezpieczeństwo danych — wymagana pełna polityka RODO, szyfrowanie na poziomie bazy, backupy i testy restore.
- Konkurencja z dużymi sieciami — koncentrować się na lokalnym wsparciu, szybkim uruchamianiu i lepszej obsłudze klienta.

## 13. Rekomendacje techniczne i komercyjne

- Uruchomić 3 pilotaże w Szczecinie: 1) klinika miejskiej prywatnej, 2) prywatna klinika specjalistyczna, 3) sieć 2 placówek.
- Wprowadzić dodatkową ofertę „Marketing Starter” — szybkie przygotowanie treści SEO przez agent‑platform w 7 dni.
- Pilnie rozważyć dodanie integracji wideokonsultacji (np. Jitsi/Twilio) jako upsell.
- Przygotować dokument RODO + umowę powierzenia przetwarzania danych przed startem sprzedaży.

## 14. Załączniki

- Notatki techniczne: lista głównych plików i modułów (z audytu repo):
  - `src/hooks/usePriceListSSE.ts` — klient SSE dla dynamicznego cennika
  - `src/server/services/priceManagementService.ts` — logika price manager
  - `src/app/api/procedures/price-list/route.ts` — API cennika
  - `src/app/api/bookings/consultation/route.ts` — endpoint rezerwacji
  - `src/app/[locale]/admin/*` — panel admin
  - `src/server/services/agent-platform/*` — agent automation

---

W przypadku akceptacji oferty przygotuję formalną wycenę projektową (SOW) i umowę wdrożeniową oraz opcjonalny pakiet demonstracyjny/pilotażowy dla 3 klinik w Szczecinie.

---
Phase Status: System 21 (Final Polish Orchestrator) — przygotowany biznesplan i wytyczne komercyjne.
Optimizations Made: uwzględniono systemy 9 (SEO), 10 (Performance, SSE), 11 (UX — booking flow), 16 (brand consistency via white‑label approach).
Compliance Check: System 8 (PII/RODO) — wskazano konieczność polityk i umów; System 17 (Accessibility) — wymagane testy WCAG dla frontendu.
Agents Used: Explore, ResearcherAgent, amc-engineering, amc-medical.
