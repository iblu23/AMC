# Unified Price List Frontend Content (Current)

Source: `src/components/UnifiedPriceList.tsx`

This document captures the pricing content currently displayed by the Unified Price List frontend.

## Dynamic catalog content rendered in the list

The procedure catalog is rendered dynamically from the public price-list API and displayed with the following frontend-visible fields:

- Category name
- Category icon (if available)
- Procedure name
- Procedure subcategory (or fallback group: `Pozostałe zabiegi`)
- Procedure duration (minutes)
- Short description
- Full description (in expanded section)
- Primary display price (`Price` / `From`)
- Secondary price label (`Range ...`, exact fallback, or physician variance text)
- Physician pricing rows (doctor name, title, and doctor-specific price)
- Additional information key/value rows
- Additional costs (`label` + `formattedAmount`, including ranges)

Related UI/label content shown in the component:

- `Procedure`
- `Price`
- `From`
- `Range`
- `Compare prices`
- `View details`
- `Hide details`
- `Physician pricing`
- `Price comparison by physician`
- `Procedure overview`
- `Additional information`
- `Search results`
- `Clear search`
- `Clear filters`
- `No procedures match your search.`

## Static pricing information block (verbatim frontend copy)

### Ważne informacje

### Warunki cenowe, organizacyjne i rozliczeniowe AMC

Ceny operacji poprawkowych /reoperacji po zabiegach wykonywanych w innych szpitalach/klinikach/ - cena podstawowa + 20-30% dopłaty.

Cennik AMC zawiera ceny brutto (wliczony podatek VAT). Cena zabiegu zawiera pełną opiekę:

- lekarską,
- anestezjologiczną,
- pielęgniarską,
- zakwaterowanie,
- wyżywienie,
- opatrunki - w czasie wymaganego po operacji pobytu w AMC.

Ceny mogą ulec zmianie w zależności od stopnia skomplikowania zabiegu.

Każda dodatkowa doba w AMC, nie uwarunkowana względami medycznymi, jest dodatkowo płatna: 800 zł.

Po zabiegu Pacjenci otrzymują jeden zestaw niezbędnej specjalistycznej odzieży medycznej.

Wszystkie wizyty po zabiegu, do momentu zdjęcia szwów włącznie, - są bezpłatne. Wymagana wizyta kontrolna: po kilku miesiącach od zabiegu (wg zaleceń pooperacyjnych) - płatna: 150 zł.

PO UPŁYWIE 3 MIESIĘCY OD WYKONANEGO W AMC ART MEDICAL CENTER ZABIEGU OPERACYJNEGO, WSZELKIE DZIAŁANIA MEDYCZNE PODJĘTE U PACJENTA/TKI PODLEGAJĄ OPŁATOM WEDŁUG CENNIKA.

Powyższy cennik nie stanowi oferty w rozumieniu przepisów prawa cywilnego, a ceny są cenami orientacyjnymi i są uzgadniane indywidualnie pomiędzy stronami w trakcie konsultacji. Nietypowe operacje - ceny negocjowane.

Płatność za zabieg gotówką w dniu zabiegu przed operacją lub wpłata na konto. W przypadku płatności przelewem, w AMC prosimy pojawić się z potwierdzeniem przelewu.

Na życzenie pacjentów oferujemy (za dodatkową opłatą) specjalistyczne zaopatrzenie medyczne:

- staniki pooperacyjne
- pasy brzuszne
- ubrania uciskowe
- inne zaopatrzenie.

KOSZT WYNAJĘCIA APARTAMENTU NAD AMC: 300 zł/doba (bez wyżywienia).

Drogi Pacjencie

- PROSIMY O WPŁATĘ 10% ZADATKU NA KONTO AMC - W CIĄGU 7 DNI OD MOMENTU UMÓWIENIA TERMINU ZABIEGU (W TREŚCI PRZELEWU PROSIMY O PODANIE DATY OPERACJI ORAZ IMIENIA I NAZWISKA PACJENTA),
- BRAK POTWIERDZENIA TRAKTOWANY BĘDZIE JAKO REZYGNACJA Z OPERACJI, - CO JEST JEDNOZNACZNE Z UTRATĄ 10% ZADATKU,
- OSOBY, KTÓRE NIE UKOŃCZYŁY 18 ROKU ŻYCIA - DO AMC ZGŁASZAJĄ SIĘ POD OPIEKĄ RODZICÓW LUB OPIEKUNA PRAWNEGO,
- INFORMACJE O ODWOŁANIU / REZYGNACJI Z ZABIEGU PROSIMY PILNIE ZGŁASZAĆ TELEFONICZNIE POD NR TEL. 91 820 20 20

NR KONTA AMC ART MEDICAL CENTER: 16 1090 2806 0000 0001 6094 0648

Przypominamy, że niektóre zabiegi zdrowotne z zakresu chirurgii plastycznej, chirurgii ogólnej oraz rekonstrukcyjnej, np. gigantomastia, rekonstrukcja piersi, plastyka przepukliny brzusznej, plastyka przegrody nosa itd., mogą być refundowane przez zagraniczne kasy chorych.

Na życzenie pacjenta/tki wystawiamy odpłatnie wstępny kosztorys planowanego zabiegu operacyjnego, stanowiący podstawę do rozliczenia z ubezpieczycielem (kasa chorych). Nie pośredniczymy, w załatwianiu formalności z firmą ubezpieczeniową.

## Notes about live values

- Procedure rows, categories, doctor overrides, and converted amounts are loaded from `/api/procedures/price-list`.
- Currency-specific notices shown by the frontend include rate source and fallback notice when non-PLN conversion data is unavailable.
