# FIGURA 6: SPECZYFIKACJA GRAFICZNA

## HIERARCHIA PRIORYTETÓW FINAL POLISH ORCHESTRATOR

### Opis ogólny:
Piramida 3-poziomowa priorytetów z konfliktowym rozstrzyganiem i koordynacją systemów.

### Układ:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FIGURA 6                                         │
│           FINAL POLISH ORCHESTRATOR (SYSTEM 21)                              │
│                    Hierarchia priorytetów                                    │
│                                                                              │
│  ╔═══════════════════════════════════════════════════════════════════════════╗│
│  ║   ┌───────────────────────────────────────────────────────────────────┐  ║│
│  ║   │                    PRIORYTET 1: ACCESSIBILITY & SAFETY            │  ║│
│  ║   │                    (Niepodlegające kompromisowi)                   │  ║│
│  ║   │                                                                   │  ║│
│  ║   │  ┌─────────────────────────┐  ┌─────────────────────────┐          │  ║│
│  ║   │  │ System 17:              │  │ System 8:               │          │  ║│
│  ║   │  │ Accessibility           │  │ Security &              │          │  ║│
│  ║   │  │ Enforcement             │  │ Compliance              │          │  ║│
│  ║   │  │ ┌─────────────────────┐   │  │ ┌─────────────────────┐ │          │  ║│
│  ║   │  │ │ • Contrast > 7:1  │   │  │ │ • PII Scrubbing     │ │          │  ║│
│  ║   │  │ │ • Keyboard Nav    │   │  │ │ • Secret Guard      │ │          │  ║│
│  ║   │  │ │ • Screen Reader   │   │  │ │ • Risk Class        │ │          │  ║│
│  ║   │  │ │ • ARIA Valid      │   │  │ │ • GDPR/HIPAA        │ │          │  ║│
│  ║   │  │ └─────────────────────┘   │  │ └─────────────────────┘ │          │  ║│
│  ║   │  │                         │  │                         │          │  ║│
│  ║   │  │ [MANDATORY] ████████    │  │ [MANDATORY] ████████    │          │  ║│
│  ║   │  └─────────────────────────┘  └─────────────────────────┘          │  ║│
│  ║   └───────────────────────────────────────────────────────────────────┘  ║│
│  ║                                    ▲                                       ║│
│  ║                                    │                                       ║│
│  ║   ┌───────────────────────────────────────────────────────────────────┐  ║│
│  ║   │                    PRIORYTET 2: TRUST & CLARITY                   │  ║│
│  ║   │                                                                   │  ║│
│  ║   │  ┌─────────────────────────┐  ┌─────────────────────────┐          │  ║│
│  ║   │  │ System 13:              │  │ System 20:              │          │  ║│
│  ║   │  │ Content Quality         │  │ Reputation &            │          │  ║│
│  ║   │  │ E-E-A-T Engine          │  │ Trust Signal            │          │  ║│
│  ║   │  │ ┌─────────────────────┐   │  │ ┌─────────────────────┐ │          │  ║│
│  ║   │  │ │ • Credentials     │   │  │ │ • Verified Testim.  │ │          │  ║│
│  ║   │  │ │ • Clinic Standards│   │  │ │ • Medical Authority │ │          │  ║│
│  ║   │  │ │ • Recovery Depth  │   │  │ │ • Review Schema     │ │          │  ║│
│  ║   │  │ │ • Variability Lang│   │  │ │ • Trust Badges      │ │          │  ║│
│  ║   │  │ └─────────────────────┘   │  │ └─────────────────────┘ │          │  ║│
│  ║   │  └─────────────────────────┘  └─────────────────────────┘          │  ║│
│  ║   └───────────────────────────────────────────────────────────────────┘  ║│
│  ║                                    ▲                                       ║│
│  ║                                    │                                       ║│
│  ║   ┌───────────────────────────────────────────────────────────────────┐  ║│
│  ║   │                    PRIORYTET 3: CONVERSION & VISUAL               │  ║│
│  ║   │                                                                   │  ║│
│  ║   │  ┌─────────────────────────┐  ┌─────────────────────────┐          │  ║│
│  ║   │  │ System 11:              │  │ System 12:              │          │  ║│
│  ║   │  │ UX Polish &             │  │ CRO System              │          │  ║│
│  ║   │  │ Microinteraction        │  │                         │          │  ║│
│  ║   │  │ ┌─────────────────────┐   │  │ ┌─────────────────────┐ │          │  ║│
│  ║   │  │ │ • Glassmorphism   │   │  │ │ • CTA Optimization  │ │          │  ║│
│  ║   │  │ │ • Animations      │   │  │ │ • Funnel Analysis   │ │          │  ║│
│  ║   │  │ │ • 4px/8px Grid    │   │  │ │ • A/B Testing       │ │          │  ║│
│  ║   │  │ │ • Motion Design   │   │  │ │ • Conversion Copy     │ │          │  ║│
│  ║   │  │ └─────────────────────┘   │  │ └─────────────────────┘ │          │  ║│
│  ║   │  └─────────────────────────┘  └─────────────────────────┘          │  ║│
│  ║   │                                                                   │  ║│
│  ║   │  ┌─────────────────────────┐                                      │  ║│
│  ║   │  │ System 16:              │                                      │  ║│
│  ║   │  │ Visual & Brand          │                                      │  ║│
│  ║   │  │ Consistency             │                                      │  ║│
│  ║   │  │ ┌─────────────────────┐                                      │  ║│
│  ║   │  │ │ • Design Tokens   │                                      │  ║│
│  ║   │  │ │ • Typography      │                                      │  ║│
│  ║   │  │ │ • Color System    │                                      │  ║│
│  ║   │  │ │ • Spacing Grid    │                                      │  ║│
│  ║   │  │ └─────────────────────┘                                      │  ║│
│  ║   │  └─────────────────────────┘                                      │  ║│
│  ║   └───────────────────────────────────────────────────────────────────┘  ║│
│  ╚═══════════════════════════════════════════════════════════════════════════╝│
│                                                                              │
│  REJECTION CRITERIA (Kryteria odrzucenia):                                    │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │ ❌ KEYWORD STUFFING  │ ❌ CTA INFLATION  │ ❌ PROOF OVERLOAD          │  │
│  │ ❌ CONTRAST FAILURE  │ ❌ PII LEAK       │                            │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  KOORDYNOWANE SYSTEMY:                                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │                                                                         │  │
│  │     S11 (UX) ◄──────── S21 (Orchestrator) ────────► S16 (Brand)        │  │
│  │        ▲                    │                         ▲                │  │
│  │        └────────────────────┼─────────────────────────┘                │  │
│  │                             │                                         │  │
│  │     S17 (A11y) ◄────────────┼─────────────────────► S20 (Trust)       │  │
│  │       [mandatory]           │                       [mandatory]          │  │
│  │                             │                                         │  │
│  │     S9 (SEO) ◄──────────────┴───────────────────────► S12 (CRO)        │  │
│  │                                                                         │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  CONFLICT RESOLUTION ORDER: Accessibility & Safety → Trust & Clarity →          │
│                             Conversion & Visual                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Kolory:
- **Poziom 1 (Accessibility & Safety):** Czerwony/ciemnopomarańczowy (#FF5722 lub #BF360C) - najwyższy priorytet, ostrzeżenie
- **Poziom 2 (Trust & Clarity):** Żółty/złoty (#FFC107 lub #F9A825) - średni priorytet
- **Poziom 3 (Conversion & Visual):** Zielony/jasnozielony (#4CAF50 lub #2E7D32) - najniższy priorytet
- **Tło całości:** Jasnoszary (#FAFAFA)
- **Ramki:** Ciemnoszary (#333333)
- **System 21 (Orchestrator):** Wyróżniony kolorem (np. niebieski #1565C0) w centrum diagramu koordynacji

### Symbole:
- ████████ = Wskaźnik obligatoryjności (100% wymagane)
- ❌ = Kryterium odrzucenia
- ◄──► = Dwukierunkowa koordynacja

### Oznaczenia cyfrowe:
1. Poziom 1: System 17 (Accessibility) + System 8 (Security)
2. Poziom 2: System 13 (Content/E-E-A-T) + System 20 (Trust)
3. Poziom 3: System 11 (UX) + System 12 (CRO) + System 16 (Brand)
4. Rejection criteria (6 pozycji)
5. Diagram koordynacji System 21 (centrum)
6. S9 (SEO) i S12 (CRO) na dole

---

## ZALECENIA WYKONAWCZE DLA GRAFIKA

### Wybór narzędzi:
- **Adobe Illustrator** - najlepsza jakość wektorowa
- **Figma** - dobra współpraca i eksport PDF/SVG
- **Draw.io / diagrams.net** - darmowa alternatywa, eksport PDF
- **Inkscape** - darmowa alternatywa open-source

### Format eksportu:
1. **PDF wektorowy** (zalecany) - osadzony czcionkami
2. **SVG** - jeśli UPRP akceptuje
3. **PNG 300 DPI** - jako backup (min. 2480×3508 px dla A4)

### Weryfikacja przed wysłaniem:
- [ ] Wszystkie 6 figur mają poprawne numerowanie
- [ ] Wszystkie elementy opisane cyframi w legendzie
- [ ] Tekst czytelny (min. 10pt przy skali 100%)
- [ ] Marginesy min. 2 cm
- [ ] Kolory wyróżniające systemy mandatoryjne (S8, S17)
- [ ] Ramki i strzałki wyraźne
- [ ] Legenda pod każdym rysunkiem

### Kontakt z UPRP w razie wątpliwości:
- Tel.: +48 22 579 05 00
- E-mail: urzad@uprp.pl

---

*Specyfikacja przygotowana 9 czerwca 2026 r.*
