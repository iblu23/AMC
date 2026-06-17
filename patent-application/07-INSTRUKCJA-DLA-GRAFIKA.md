# INSTRUKCJA DLA GRAFIKA / RZECZNIKA PATENTOWEGO

## Przygotowanie właściwych rysunków graficznych do zgłoszenia patentowego

---

## WPROWADZENIE

Dokumentacja zawiera 6 rysunków (Fig. 1-6) przedstawiających architekturę 21-System Mesh. 
Rysunki w obecnej formie są diagramami tekstowymi (ASCII), które należy przekształcić w profesjonalne rysunki graficzne zgodne z wymogami UPRP.

---

## WYMAGANIA UPRP DLA RYSUNKÓW

### Formaty plików:
| Format | Akceptowalność | Uwagi |
|--------|----------------|-------|
| **PDF** | ✅ Preferowany | Wektorowy, osadzone czcionki |
| **TIFF** | ✅ Akceptowany | Min. 300 DPI, bez kompresji stratnej |
| **PNG** | ✅ Akceptowany | Min. 300 DPI, przezroczystość OK |
| **JPG** | ⚠️ Akceptowany | Min. 300 DPI, bez kompresji "webowej" |
| **SVG** | ❓ Do weryfikacji | Zapytać UPRP przed użyciem |

### Parametry techniczne:
- **Rozdzielczość:** min. 300 DPI (dots per inch)
- **Rozmiar:** max. A4 (210×297mm) dla pojedynczej figury
- **Marginesy:** min. 2 cm od krawędzi
- **Czcionka:** min. 10pt przy skali 100% (zalecane 11-12pt)
- **Kolory:** dozwolone, ale zabezpieczyć przed nieczytelnością w druku czarno-białym

---

## ZESTAWIENIE RYSUNKÓW

### Figura 1: Topologia sieci mesh 21 subsystemów
**Plik źródłowy:** `05-RYSUNKI.md` (sekcja FIGURA 1)  
**Typ:** Diagram blokowy (schemat architektury)

**Co narysować:**
- 21 bloków oznaczonych S1-S21 (prostokąty lub okręgi)
- Układ: 3 rzędy po 7 systemów LUB układ kołowy/honeycomb
- Linie połączeń między WSZYSTKIMI systemami (fully connected mesh)
- **S8 i S17 wyróżnione** - czerwona ramka lub wypełnienie

**Legenda na rysunku:**
```
Legenda:
S1-S21 = Subsystemy
────── = Komunikacja bezpośrednia (mesh)
[█]    = Systemy obligatoryjne (niepodlegające wyłączeniu)
```

**Kolory:**
- S1-S7, S9-S16, S18-S21: jasnoniebieskie wypełnienie (#E3F2FD)
- S8 i S17: jasnoczerwone wypełnienie (#FFEBEE) lub pomarańczowe (#FFF3E0)
- Linie: szare (#666666)
- Tekst: czarny (#000000)

---

### Figura 2: Schemat routingu semantycznego
**Plik źródłowy:** `05-RYSUNKI.md` (sekcja FIGURA 2)  
**Typ:** Flowchart (schemat przepływu)

**Co narysować:**
- 5 bloków w pionie (Etap 1 → Etap 5)
- Strzałki pomiędzy blokami
- Wewnątrz bloku 3: tabela "SKILL REGISTRY" z kolumnami: SKILL_NAME, EMBEDDING, RISK_LEVEL
- W bloku 4: trzy kolumny: STANDARD (zielona), HIPAA (czerwona), GDPR (pomarańczowa) - zaznaczyć wybraną

**Kluczowe parametry do wyróżnienia:**
```
SEMANTIC_MIN_SCORE = 0.11
MAX_RESULTS = 6
score = cos(query, skill) + keyword_boost × 0.3
```

**Kolory:**
- STANDARD: zielony (#E8F5E9)
- HIPAA: czerwony (#FFEBEE)
- GDPR: pomarańczowy (#FFF3E0)
- Etapy: jasnoniebieskie bloki (#E3F2FD)

---

### Figura 3: 7-fazowy pipeline przetwarzania
**Plik źródłowy:** `05-RYSUNKI.md` (sekcja FIGURA 3)  
**Typ:** Diagram sekwencyjny

**Co narysować:**
- 7 bloków w poziomie (ANALYZE → PRUNE → UPGRADE → OPTIMIZE → VALIDATE → POLISH → GROWTH)
- Strzałki między fazami (→)
- **Faza 5 (VALIDATE) wyróżniona** - to kluczowa faza z bramkami
- Pod spodem tabela "BRAMKI WALIDACYJNE" z 5 wierszami
- System 4 (Logging) jako blok połączony ze wszystkimi fazami

**Nazwy faz:**
1. ANALYZE (Systemy 1, 6, 7)
2. PRUNE
3. UPGRADE
4. OPTIMIZE (System 10)
5. VALIDATE (System 5 + bramki)
6. POLISH (Systemy 21, 11, 16, 17, 20)
7. GROWTH (Systemy 9, 14, 15, 18, 12)

**Kolory:**
- Gradient od niebieskiego (#E3F2FD) do zielonego (#E8F5E9)
- Faza 5 (Validate): żółty (#FFF9C4) - wyróżnienie

---

### Figura 4: Klasyfikacja ryzyka i compliance
**Plik źródłowy:** `05-RYSUNKI.md` (sekcja FIGURA 4)  
**Typ:** Diagram decyzyjny (drzewo decyzyjne)

**Co narysować:**
- Blok wejścia: "WEJŚCIE ZADANIA" (z przykładem PESEL)
- Blok detekcji PII z listą checkboxów (✅ PESEL wykryty)
- Trzy bloki klasyfikacyjne: STANDARD (🔓), HIPAA (🔒), GDPR (🛡️)
- **Wybrana ścieżka HIPAA wyróżniona** (grubsza ramka)
- Duży blok "HIPAA-COMPLIANT EXECUTION PATH" z 4 krokami:
  1. PII SCRUBBING
  2. AGENT SELECTION
  3. ENCRYPTION
  4. AUDIT LOG (z przykładem JSON)
- Dwa bloki u dołu: "S8: SECURITY [REQUIRED]" i "S17: ACCESSIBILITY [REQUIRED]"

**Symbole:**
- 🔓 = STANDARD (zielony)
- 🔒 = HIPAA (czerwony, aktywny)
- 🛡️ = GDPR (pomarańczowy)

---

### Figura 5: Strukturalne logowanie operacji
**Plik źródłowy:** `05-RYSUNKI.md` (sekcja FIGURA 5)  
**Typ:** Kombinacja diagramu przepływu + struktury danych

**Co narysować:**
- **Góra:** Diagram przepływu z 3 kolumnami: Użytkownik → System 4 → Storage
- Strzałki z opisami akcji (Zadanie → Generowanie correlation_id → LOG ENTRY)
- **Środek:** Duży blok z przykładem JSON (kod na ciemnym tle, kolorowe składniki)
- **Dół:** "Correlation Chain" - drzewko pokazujące jak operacje główne dzielą się na podoperacje z tym samym correlation_id

**Wyróżnienia w JSON:**
- `correlation_id` - pomarańczowy
- `actor` - niebieski
- `compliance_class` - zielony/czerwony w zależności od klasy

---

### Figura 6: Hierarchia priorytetów Final Polish Orchestrator
**Plik źródłowy:** `06-SPECYFIKACJA-FIGURA6.md`  
**Typ:** Piramida 3-poziomowa + diagram koordynacji

**Co narysować:**
- **Piramida 3-poziomowa:**
  - Poziom 1 (góra): ACCESSIBILITY & SAFETY - System 17 + System 8 (czerwone)
  - Poziom 2 (środek): TRUST & CLARITY - System 13 + System 20 (żółte)
  - Poziom 3 (dół): CONVERSION & VISUAL - System 11, 12, 16 (zielone)
  
- **Pod piramidą:** Tabela REJECTION CRITERIA z 5 kryteriami odrzucenia (❌)

- **Na dole:** Diagram koordynacji - System 21 (S21) w centrum, połączony z:
  - S11 (UX)
  - S16 (Brand)
  - S17 (A11y) [mandatory]
  - S20 (Trust) [mandatory]
  - S9 (SEO)
  - S12 (CRO)

---

## ZALECENIA TECHNICZNE

### Oprogramowanie:

**Opcja 1: Adobe Illustrator (zalecana dla profesjonalistów)**
- Eksport PDF z osadzonymi czcionkami
- Zachowanie krzywych wektorowych
- Najlepsza jakość

**Opcja 2: Figma (darmowa alternatywa)**
- Dobry dla współpracy
- Eksport PDF i PNG
- Biblioteki komponentów

**Opcja 3: Draw.io (diagrams.net) - najprostsza**
- Darmowa
- Gotowe kształty dla diagramów
- Eksport PDF, PNG, SVG
- **Zalecana dla nie-grafików**

### Kolorystyka (paleta):```css
/* Systemy standardowe */
--system-standard-bg: #E3F2FD;       /* Jasnoniebieski */
--system-standard-border: #1565C0;   /* Ciemnoniebieski */

/* Systemy mandatoryjne (S8, S17) */
--system-mandatory-bg: #FFEBEE;      /* Jasnoczerwony */
--system-mandatory-border: #C62828;  /* Ciemnoczerwony */

/* Klasy compliance */
--class-standard: #E8F5E9;    /* Zielony */
--class-hipaa: #FFEBEE;       /* Czerwony */
--class-gdpr: #FFF3E0;        /* Pomarańczowy */

/* Tekst i linie */
--text-primary: #212121;      /* Prawie czarny */
--text-secondary: #616161;    /* Szary */
--lines: #9E9E9E;             /* Jasnoszary */

/* Wyróżnienia */
--highlight-yellow: #FFF9C4;  /* Żółty dla faz ważnych */
--highlight-orange: #FFE0B2;  /* Pomarańczowy */
```

### Czcionki:
- **Główna:** Arial, Helvetica lub Liberation Sans (sans-serif)
- **Kod/techniczna:** Consolas, Courier New lub Liberation Mono (monospace)
- **Rozmiar:** min. 10pt dla tekstu, 12pt dla nagłówków

---

## PRZYKŁADOWY PLIK WYNIKOWY

### Nazewnictwo plików:
```
AMC_PATENT_FIG_1_TOPOLOGY.pdf
AMC_PATENT_FIG_2_ROUTING.pdf
AMC_PATENT_FIG_3_PIPELINE.pdf
AMC_PATENT_FIG_4_COMPLIANCE.pdf
AMC_PATENT_FIG_5_LOGGING.pdf
AMC_PATENT_FIG_6_PRIORITIES.pdf
```

### Struktura każdego rysunku:
1. **Nagłówek:** "FIGURA X" (góra, wyśrodkowane)
2. **Tytuł:** (pod numerem, np. "Topologia sieci mesh 21 subsystemów")
3. **Główny diagram:** (centrum, max. wymiary)
4. **Legenda:** (dół, wyjaśnienie symboli)
5. **Marginesy:** min. 2 cm

---

## WERYFIKACJA PRZED ZŁOŻENIEM

### Checklist:
- [ ] Wszystkie 6 figur przygotowane
- [ ] Każda figura zaczyna się od "FIGURA X"
- [ ] Czcionka min. 10pt wszędzie
- [ ] S8 i S17 wyróżnione na wszystkich rysunkach gdzie występują
- [ ] Correlation ID wyróżniony na Figurze 5
- [ ] HIPAA path wyróżniona na Figurze 4
- [ ] Validate (faza 5) wyróżniona na Figurze 3
- [ ] Brak błędów ortograficznych
- [ ] Wszystkie oznaczenia cyfrowe wytłumaczone w legendzie
- [ ] Eksport min. 300 DPI (dla rastrów)

---

## KONTAKT I WSPARCIE

### W przypadku pytań:
1. **Urząd Patentowy (UPRP):**
   - Tel.: +48 22 579 05 00
   - E-mail: urzad@uprp.pl
   - Strona: www.uprp.pl

2. **W sprawie treści technicznej rysunków:**
   - Odnieść się do plików w katalogu `/home/iblu/AMC/patent-application/`
   - Dokumentacja techniczna w `02-OPIS-WYNALAZKU.md`

---

## SZACUNKOWY CZAS I KOSZTY

### Jeśli wykonuje to grafik profesjonalista:
- **Szacunkowy czas:** 2-3 dni robocze
- **Szacunkowy koszt:** 500-1500 PLN (zależnie od doświadczenia)

### Jeśli wykonuje to rzecznik patentowy / osoba bez doświadczenia graficznego:
- **Szacunkowy czas:** 4-6 dni
- **Narzędzie:** Draw.io (darmowe, proste)
- **Koszt:** tylko czas

---

## UWAGI KOŃCOWE

1. **Nie trzeba być artystą** - UPRP wymaga czytelności, nie piękna artystycznego
2. **Lepiej prościej** - zbyt skomplikowane rysunki są trudne do zrozumienia
3. **Konsystencja** - używać tych samych kolorów dla tych samych elementów na wszystkich figurach
4. **Skalowalność** - przygotować w wersji wektorowej (PDF/SVG) aby można było powiększać bez utraty jakości

---

*Instrukcja przygotowana 9 czerwca 2026 r.*  
*Wersja 1.0*
