# RYSUNKI I ICH SZCZEGÓŁOWY OPIS

## ARCHITEKTURA SIECI MESH 21 SUBSYSTEMÓW

---

## FIGURA 1: Topologia sieci mesh 21 subsystemów

### Opis rysunku:
Figura 1 przedstawia schematyczny diagram topologii sieci mesh, w której 21 autonomicznych subsystemów (oznaczonych S1-S21) komunikuje się bezpośrednio ze sobą bez centralnego koordynatora.

### Schemat blokowy:
```
                    ┌─────────────────────────────────────┐
                    │      TOPOLOGIA MESH 21-SYSTEM       │
                    │    (Fully Connected Architecture)   │
                    └─────────────────────────────────────┘

    ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐
    │ S1  │◄────►│ S2  │◄────►│ S3  │◄────►│ S4  │◄────►│ S5  │◄────►│ S6  │◄────►│ S7  │
    │SECURE│      │SKILL│      │ORCH │      │LOG  │      │VAL  │      │PROMPT│      │MEM  │
    └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘
       ▲            ▲            ▲            ▲            ▲            ▲            ▲
       └────────────┴────────────┴────────────┴────────────┴────────────┴────────────┘
                                          │
                                          ▼
    ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐
    │ S8  │◄────►│ S9  │◄────►│ S10 │◄────►│ S11 │◄────►│ S12 │◄────►│ S13 │◄────►│ S14 │
    │SEC  │      │SEO  │      │CWV  │      │UX   │      │CRO  │      │E-EAT│      │SCHEM│
    └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘
       ▲            ▲            ▲            ▲            ▲            ▲            ▲
       └────────────┴────────────┴────────────┴────────────┴────────────┴────────────┘
                                          │
                                          ▼
    ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐      ┌─────┐
    │ S15 │◄────►│ S16 │◄────►│ S17 │◄────►│ S18 │◄────►│ S19 │◄────►│ S20 │◄────►│ S21 │
    │LINK │      │BRAND│      │A11Y │      │ANAL │      │DEPLOY│      │TRUST│      │POLIS│
    └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘      └─────┘

LEGENDA:
S1  = Secure Tool Action Wrapping    S8  = Security & Compliance        S15 = Internal Linking
S2  = Dynamic Skill Registry         S9  = SEO Intelligence              S16 = Brand Consistency
S3  = Orchestration Engine           S10 = Core Web Vitals              S17 = Accessibility (mandatory)
S4  = Structured Logging             S11 = UX Polish                    S18 = Analytics
S5  = Validation Pipeline            S12 = CRO System                   S19 = Deployment
S6  = Prompt Templating              S13 = Content Quality/E-E-A-T      S20 = Trust/Reputation
S7  = Persistent Memory              S14 = Structured Data                S21 = Final Polish

◄────► = Dwukierunkowa komunikacja bezpośrednia (brak centralnego hub)
```

### Elementy rysunku:
- **S1-S21** - Oznaczenia 21 subsystemów
- **Strzałki dwukierunkowe** - Bezpośrednie połączenia komunikacyjne między systemami
- **Brak centralnego węzła** - Kluczowa cecha topologii mesh
- **Pogrubione ramki dla S8 i S17** - Systemy obligatoryjne (non-optional)

---

## FIGURA 2: Schemat routingu semantycznego

### Opis rysunku:
Figura 2 przedstawia schemat procesu routingu semantycznego zadania od użytkownika do odpowiednich agentów, z wykorzystaniem embeddings i podobieństwa kosinusowego.

### Schemat blokowy:
```
ETAP 1: WEJŚCIE UŻYTKOWNIKA
┌────────────────────┐
│  "Zoptymalizuj     │
│   stronę           │
│   liposukcji       │
│   pod kątem SEO    │
│   i dostępności"   │
└────────────────────┘
          │
          ▼

ETAP 2: GENEROWANIE EMBEDDING (System 6 + 2)
┌─────────────────────────────────────────────────────────────┐
│  QUERY EMBEDDING                                            │
│  ┌─────────────────────────────────────────────────────┐     │
│  │ [0.12, -0.45, 0.89, ..., 0.33]  32-wymiarowy wektor│     │
│  └─────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
          │
          ▼

ETAP 3: WYSZUKIWANIE W REJESTRZE SKILLI
┌─────────────────────────────────────────────────────────────┐
│  SKILL REGISTRY                                             │
│  ┌───────────────────────────────────────────────────────┐   │
│  │ SKILL_NAME        │ EMBEDDING          │ RISK_LEVEL │   │
│  ├───────────────────┼────────────────────┼────────────┤   │
│  │ optimize_seo      │ [0.11, -0.42, ...] │ standard   │   │
│  │ check_a11y        │ [0.09, -0.38, ...] │ standard   │   │
│  │ update_patient    │ [-0.2, 0.88, ...]  │ hipaa      │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                               │
│  score = cos(query, skill) + keyword_boost × 0.3             │
│  PRÓG: _SEMANTIC_MIN_SCORE = 0.11                            │
│  MAX WYNIKÓW: 6                                               │
└─────────────────────────────────────────────────────────────┘
          │
          ▼

ETAP 4: KLASYFIKACJA RYZYKA
┌─────────────────────────────────────────────────────────────┐
│  RISK CLASSIFICATION                                        │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐        │
│  │  STANDARD   │    │    HIPAA    │    │    GDPR     │        │
│  │  (zielony)  │    │   (czerw.)  │    │   (pomara.) │        │
│  │  Brak PII   │    │ Dane medycz│    │ Dane osob.  │        │
│  │  ⬜ NIEAKT. │    │   ✅ AKTYWNA│    │   ⬜ NIEAKT.│        │
│  └─────────────┘    └─────────────┘    └─────────────┘        │
│  WYNIK: "standard"                                           │
└─────────────────────────────────────────────────────────────┘
          │
          ▼

ETAP 5: PARALLEL EXECUTION
┌─────────────────────────────────────────────────────────────┐
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐   │
│  │  S9     │    │  S17    │    │  S10    │    │  S13    │   │
│  │  SEO    │    │  A11Y   │    │  CWV    │    │ E-E-A-T │   │
│  └────┬────┘    └────┬────┘    └────┬────┘    └────┬────┘   │
│       └──────────────┼──────────────┼──────────────┘         │
│                      │              │                        │
│                      ▼              ▼                        │
│               ┌───────────────────────────────┐              │
│               │   SYNCHRONIZACJA WYNIKÓW      │              │
│               └───────────────────────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

### Elementy rysunku:
- **Strzałki przepływu** - Kierunek przepływu zadania przez system
- **Bloki procesów** - Poszczególne etapy routingu
- **Tabele** - Reprezentacje danych (embeddingi, skills, risk)
- **Parametry** - Wartości progowe i limity

---

## FIGURA 3: Siedemfazowy pipeline przetwarzania

### Opis rysunku:
Figura 3 przedstawia diagram sekwencyjny 7-fazowego pipeline'u przetwarzania zadań, z zaznaczeniem bramek walidacyjnych.

### Schemat blokowy:
```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    7-FAZOWY PIPELINE PRZETWARZANIA                                  │
└─────────────────────────────────────────────────────────────────────────────────────┘

Faza 1          Faza 2          Faza 3          Faza 4          Faza 5          Faza 6          Faza 7
ANALYZE    ──►  PRUNE      ──►  UPGRADE    ──►  OPTIMIZE   ──►  VALIDATE   ──►  POLISH     ──►  GROWTH
(Analiza)       (Przycięcie)   (Aktualiz.)    (Optymaliz.)   (Walidacja)    (Doprac.)      (Wzrost)

┌────────┐      ┌────────┐      ┌────────┐      ┌────────┐      ┌────────┐      ┌────────┐      ┌────────┐
│SYSTEM 1│      │ Dead   │      │Library │      │  CWV   │      │GATES:  │      │SYSTEM21│      │ SEO    │
│SYSTEM 6│      │ code   │      │updates │      │Bundle  │      │        │      │SYSTEM11│      │Schema  │
│SYSTEM 7│─────►│removal │─────►│Migrat. │─────►│Analysis│─────►│BUILD   │─────►│SYSTEM16│─────►│Links   │
│Planner │      │cleanup │      │Breaking│      │Caching │      │TYPE    │      │SYSTEM17│      │Analytics
│  RAG   │      │        │      │changes │      │        │      │LINT    │      │SYSTEM20│      │Trust   │
└────────┘      └────────┘      └────────┘      └────────┘      └────────┘      └────────┘      └────────┘
     │               │               │               │               │               │               │
     └───────────────┴───────────────┴───────────────┴───────────────┴───────────────┴───────────────┘
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │  STRUCTURAL LOGS    │
                              │    (System 4)       │
                              │                     │
                              │ • correlation_id    │
                              │ • actor             │
                              │ • compliance_class  │
                              └─────────────────────┘

BRAMKI WALIDACYJNE:
╔═══════════════════════════════════════════════════════════════════════════════════════╗
║ GATE          │ KOMENDA                    │ KRYTERIUM SUKCESU                       ║
╠═══════════════════════════════════════════════════════════════════════════════════════╣
║ BUILD GATE    │ npm run build              │ Exit code 0                            ║
║ TYPE GATE     │ npm run typecheck          │ tsc --noEmit bez błędów                ║
║ LINT GATE     │ npm run lint               │ Brak błędów ESLint                     ║
║ TEST GATE     │ npm run test               │ Pokrycie > 80%                         ║
║ SECURITY GATE │ scripts/security-check.ts  │ 44/44 punkty kontrolne                   ║
╚═══════════════════════════════════════════════════════════════════════════════════════╝
```

### Elementy rysunku:
- **Bloki faz** - 7 kolejnych faz pipeline'u
- **Strzałki przejść** - Kierunek przepływu
- **Tabela bramek** - Kryteria walidacyjne
- **Blok logów** - System 4 - Structured Logging

---

## FIGURA 4: Diagram klasyfikacji ryzyka i compliance

### Opis rysunku:
Figura 4 przedstawia schemat klasyfikacji ryzyka zadań oraz mechanizmy zapewniania zgodności z regulacjami.

### Schemat blokowy:
```
WEJŚCIE ZADANIA:
┌─────────────────────────────────────────┐
│ "Zaktualizuj rekord pacjenta           │
│  PESEL: 12345678901"                   │
└─────────────────────────────────────────┘
                    │
                    ▼

DETEKCJA PII (System 8):
┌─────────────────────────────────────────────────────────────────┐
│ PII DETECTION ENGINE                                            │
│ ┌─────────────────────────────────────────────────────────────┐   │
│ │ WZORCE DETEKCJI:                                            │   │
│ │ • PESEL: \d{11}        →  ✅ WYKRYTO PESEL                 │   │
│ │ • Email: email pattern   →  ⬜ Nie wykryto                  │   │
│ │ • Diagnosis: med terms   →  ⬜ Nie wykryto                  │   │
│ │ RAPORT: 1 wrażliwe pole wykryte (PESEL)                     │   │
│ └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼

PRZYPISANIE KLASY COMPLIANCE:
┌─────────────────────────────────────────────────────────────────┐
│                    COMPLIANCE CLASS ASSIGNMENT                  │
│                                                                 │
│    ┌─────────────────┐      ┌─────────────────┐                 │
│    │    STANDARD     │      │      HIPAA      │                 │
│    │   ┌───────┐     │      │   ┌───────┐     │                 │
│    │   │  🔓   │     │      │   │  🔒   │     │                 │
│    │   │ OPEN  │     │      │   │ LOCKED│     │                 │
│    │   └───────┘     │      │   └───────┘     │                 │
│    │                 │      │                 │                 │
│    │ Brak PII        │      │ Dane medyczne   │                 │
│    │   ⬜ NIEAKT.    │      │   ✅ AKTYWNA    │                 │
│    └─────────────────┘      └─────────────────┘                 │
│                                                                 │
│  WYNIK: compliance_class = "hipaa"                            │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼

WYKONANIE Z OCHRONĄ:
┌─────────────────────────────────────────────────────────────────┐
│  HIPAA-Compliant Execution Path                                 │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │  1. PII SCRUBBING                                       │     │
│  │     PESEL: 12345678901 → [REDACTED-PESEL]              │     │
│  │                                                         │     │
│  │  2. AGENT SELECTION                                     │     │
│  │     Tylko agenci z flagą: hipaa_certified = true       │     │
│  │                                                         │     │
│  │  3. ENCRYPTION                                          │     │
│  │     AES-256-GCM dla danych wrażliwych                  │     │
│  │                                                         │     │
│  │  4. AUDIT LOG                                           │     │
│  │     {                                                   │     │
│  │       "action": "update_patient",                      │     │
│  │       "compliance_class": "hipaa",                     │     │
│  │       "pii_scrubbed": true                             │     │
│  │     }                                                   │     │
│  └─────────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────┘

MANDATORY SYSTEMS:
┌─────────────────────────────────────────────────────────────────┐
│  SYSTEM 8: SECURITY & COMPLIANCE  │  SYSTEM 17: ACCESSIBILITY    │
│  ───────────────────────────────  │  ───────────────────────────  │
│  [REQUIRED] ████████████████████  │  [REQUIRED] ████████████████ │
│  • PII Scrubbing        [✓ ALWAYS]│  • Contrast > 7:1    [✓ ALL] │
│  • Secret Guard         [✓ ALWAYS]│  • Keyboard nav      [✓ ALL] │
│  • Risk Classification  [✓ ALWAYS]│  • Screen reader     [✓ ALL] │
│  Nie można pominąć!               │  Brak wyjątków!              │
└─────────────────────────────────────────────────────────────────┘
```

### Elementy rysunku:
- **Blok detekcji PII** - Wykrywanie danych wrażliwych
- **Diagram klas** - Trzy klasy compliance (STANDARD, HIPAA, GDPR)
- **Ścieżka wykonania** - HIPAA-compliant execution path
- **Systemy obligatoryjne** - System 8 i System 17 z opisem wymogów

---

## FIGURA 5: Schemat strukturalnego logowania operacji

### Opis rysunku:
Figura 5 przedstawia strukturę dziennika operacji (audit trail) w formacie JSON oraz mechanizm correlation ID.

### Schemat blokowy:
```
PRZEPŁYW OPERACJI I LOGOWANIE:

Użytkownik         System 4 (Logger)         Storage
    │                     │                      │
    │ Zadanie             │                      │
    │────────────────────►│                      │
    │                     │ Generuj correlation  │
    │                     │ ID: a1b2c3d4e5f6     │
    │                     │                      │
    │                     │ LOG ENTRY #1       │
    │                     │─────────────────────►│
    │                     │                      │
    │                     │     ┌───────────┐    │
    │                     │     │  Chroma   │    │
    │                     │     │ Vector DB │    │
    │                     │     └───────────┘    │
    │                     │                      │
    │ Wykonanie           │                      │
    │ przez agenta        │                      │
    │────────────────────►│                      │
    │                     │ LOG ENTRY #2       │
    │                     │ (z tym samym      │
    │                     │  correlation_id)   │
    │                     │─────────────────────►│

SCHEMAT LOGU JSON (OperationLog Schema 1.1):
┌─────────────────────────────────────────────────────────────────┐
│ {                                                               │
│   "timestamp": "2026-06-09T12:34:56.789Z",                      │
│   "level": "INFO",                                              │
│   "correlation_id": "a1b2c3d4e5f6",     ← 12-znakowy UUID      │
│   "actor": "SEOAgent",                    ← Nazwa agenta        │
│   "action": "optimize_meta_tags",         ← Akcja wykonana       │
│   "resource": "/zabiegi/liposuction",   ← Zasób modyfikowany   │
│   "compliance_class": "standard",       ← standard/hipaa/gdpr  │
│   "data": {                                                     │
│     "before": { "title": "Stara nazwa" },                       │
│     "after": { "title": "Liposukcja - Szczecin" }              │
│   }                                                             │
│ }                                                               │
└─────────────────────────────────────────────────────────────────┘

FORMAT LOGU (Dual Output):
┌─────────────────────────────────────────────────────────────────┐
│ HUMAN-READABLE                    MACHINE-READABLE (JSON)       │
│ [2026-06-09 12:34:56 INFO a1b2c3d4e5f6]  {                     │
│ amc: SEOAgent:                            "timestamp":"...",  │
│ optimize_meta_tags                        "correlation_id":   │
│ completed                                 "a1b2c3d4e5f6"    │
│                                           "actor":"SEOAgent"  │
│                                         }                     │
└─────────────────────────────────────────────────────────────────┘

ŚLEDZENIE ŁAŃCUCHA OPERACJI:
┌─────────────────────────────────────────────────────────────────┐
│  OPERACJA GŁÓWNA                    correlation_id: a1b2c3d4e5f6│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ analyze_task()          │ correlation_id: a1b2c3d4e5f6        ││
│  └────────────────────────┬────────────────────────────────────┘│
│         ┌─────────────────┼─────────────────┐                   │
│         ▼                 ▼                 ▼                   │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐           │
│  │SEO subtask  │   │A11y subtask │   │Perf subtask │           │
│  │a1b2c3d4e5f6 │   │a1b2c3d4e5f6 │   │a1b2c3d4e5f6 │           │
│  └─────────────┘   └─────────────┘   └─────────────┘           │
│         │                 │                 │                   │
│         └─────────────────┼─────────────────┘                   │
│                           ▼                                     │
│                  ┌─────────────────┐                            │
│                  │ validate()      │                            │
│                  │ a1b2c3d4e5f6    │                            │
│                  └─────────────────┘                            │
└─────────────────────────────────────────────────────────────────┘
```

### Elementy rysunku:
- **Diagram przepływu** - Logowanie operacji w czasie
- **Schemat JSON** - Struktura logu OperationLog
- **Dual format** - Human-readable vs Machine-readable
- **Correlation chain** - Śledzenie łańcucha operacji

---

## FIGURA 6: Diagram hierarchii priorytetów Final Polish Orchestrator

### Opis rysunku:
Figura 6 przedstawia hierarchię priorytetów Systemu 21 (Final Polish Orchestrator) oraz koordynację pozostałych systemów.

### Schemat blokowy:
```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    FINAL POLISH ORCHESTRATOR (SYSTEM 21)                            │
└─────────────────────────────────────────────────────────────────────────────────────┘

HIERARCHIA PRIORYTETÓW (Conflict Resolution Order):

╔═══════════════════════════════════════════════════════════════════════════════════════╗
║                                                                                       ║
║   ┌─────────────────────────────────────────────────────────────────────────────┐      ║
║   │                    PRIORYTET 1: ACCESSIBILITY & SAFETY                      │      ║
║   │                    (Niepodlegające kompromisowi)                            │      ║
║   │  ┌─────────────────────────────────────────────────────────────────────┐   │      ║
║   │  │ System 17: Accessibility Enforcement Engine                        │   │      ║
║   │  │ • Contrast Ratio > 7:1 (WCAG AAA)                                  │   │      ║
║   │  │ • Keyboard Navigation (100% coverage)                              │   │      ║
║   │  │ • Screen Reader Semantics                                           │   │      ║
║   │  │ • ARIA Compliance                                                    │   │      ║
║   │  └─────────────────────────────────────────────────────────────────────┘   │      ║
║   │  ┌─────────────────────────────────────────────────────────────────────┐   │      ║
║   │  │ System 8: Security & Compliance                                      │   │      ║
║   │  │ • PII Scrubbing                                                    │   │      ║
║   │  │ • Secret Guard                                                      │   │      ║
║   │  │ • GDPR/HIPAA Enforcement                                            │   │      ║
║   │  └─────────────────────────────────────────────────────────────────────┘   │      ║
║   └─────────────────────────────────────────────────────────────────────────────┘      ║
║                                      ▲                                                ║
║                                      │                                                ║
║   ┌─────────────────────────────────────────────────────────────────────────────┐      ║
║   │                    PRIORYTET 2: TRUST & CLARITY                              │      ║
║   │  ┌─────────────────────────────────────────────────────────────────────┐   │      ║
║   │  │ System 13: Content Quality & E-E-A-T Engine                        │   │      ║
║   │  │ System 20: Reputation & Trust Signal Engine                          │   │      ║
║   │  │ • Credentials Verification                                          │   │      ║
║   │  │ • Medical Authority (E-E-A-T)                                       │   │      ║
║   │  │ • Verified Testimonials                                             │   │      ║
║   │  └─────────────────────────────────────────────────────────────────────┘   │      ║
║   └─────────────────────────────────────────────────────────────────────────────┘      ║
║                                      ▲                                                ║
║                                      │                                                ║
║   ┌─────────────────────────────────────────────────────────────────────────────┐      ║
║   │                    PRIORYTET 3: CONVERSION & VISUAL                          │      ║
║   │  ┌─────────────────────────────────────────────────────────────────────┐   │      ║
║   │  │ System 11: UX Polish & Microinteraction Engine                       │   │      ║
║   │  │ System 12: Conversion Rate Optimization System                       │   │      ║
║   │  │ System 16: Visual & Brand Consistency Engine                         │   │      ║
║   │  │ • Glassmorphism, animations                                         │   │      ║
║   │  │ • CTA optimization                                                  │   │      ║
║   │  └─────────────────────────────────────────────────────────────────────┘   │      ║
║   └─────────────────────────────────────────────────────────────────────────────┘      ║
║                                                                                       ║
╚═══════════════════════════════════════════════════════════════════════════════════════╝

REJECTION CRITERIA (Kryteria odrzucenia):
┌─────────────────────────────────────────────────────────────────────────────────────┐
│ ❌ KEYWORD STUFFING      - Przesadne upychanie słów kluczowych                    │
│ ❌ CTA INFLATION         - Zbyt wiele wezwań do działania                           │
│ ❌ PROOF OVERLOAD        - Nadmiar dowodów/social proof                             │
│ ❌ CONTRAST FAILURE      - Niespełnienie wymogów kontrastu                          │
│ ❌ PII LEAK              - Wyciek danych osobowych                                  │
└─────────────────────────────────────────────────────────────────────────────────────┘

KOORDYNOWANE SYSTEMY:
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  S11 (UX) ←──── S21 (Orchestrator) ────► S16 (Brand)                              │
│     ↑                    │                      ↑                                    │
│     └────────────────────┼──────────────────────┘                                    │
│                          │                                                          │
│     S17 (A11y) ←─────────┼─────────► S20 (Trust)                                    │
│       (mandatory)        │          (mandatory)                                    │
│                          │                                                          │
│     S9 (SEO) ←───────────┴──────────► S12 (CRO)                                     │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### Elementy rysunku:
- **Piramida priorytetów** - Trzy poziomy hierarchii
- **Systemy mandatoryjne** - S8 i S17 na szczycie
- **Rejection criteria** - Lista kryteriów odrzucenia
- **Diagram koordynacji** - Powiązania między systemami

---

## LEGENDA DO RYSUNKÓW

### Oznaczenia użyte na rysunkach:

| Symbol | Znaczenie |
|--------|-----------|
| S1-S21 | Numery 21 subsystemów |
| ◄────► | Dwukierunkowa komunikacja bezpośrednia |
│ ───►   | Przepływ jednokierunkowy (faza pipeline) |
│ ✅     | Stan aktywny/zaliczony |
│ ⬜     | Stan nieaktywny/niezaliczony |
│ 🔓     | Klasa STANDARD (brak ograniczeń) |
│ 🔒     | Klasa HIPAA (dane medyczne, szyfrowanie) |
│ 🛡️     | Klasa GDPR (dane osobowe) |
│ ████   | Komponent obligatoryjny (niepodlegający wyłączeniu) |

### Skróty:
- **PII** - Personally Identifiable Information
- **PHI** - Protected Health Information
- **CWV** - Core Web Vitals
- **A11y** - Accessibility
- **CRO** - Conversion Rate Optimization
- **E-E-A-T** - Expertise, Authoritativeness, Trustworthiness
- **WCAG** - Web Content Accessibility Guidelines
- **SEO** - Search Engine Optimization

---

*Rysunki sporządzono zgodnie z § 8 rozporządzenia Prezesa Rady Ministrów z dnia 11 kwietnia 2001 r.*
