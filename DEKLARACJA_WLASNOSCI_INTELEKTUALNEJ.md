# DEKLARACJA WŁASNOŚCI INTELEKTUALNEJ

## SYSTEM AMC MESH — ARCHITEKTURA SIECI MESH 21 SUBSYSTEMÓW

---

## I. IDENTYFIKACJA WŁAŚCICIELA

| Pole | Wartość |
|------|---------|
| **Właściciel** | AMC Medical Platform sp. z o.o. |
| **Siedziba** | Szczecin, Polska |
| **Forma prawna** | Spółka z ograniczoną odpowiedzialnością |
| **KRS** | [Numer KRS] |
| **NIP** | [Numer NIP] |
| **REGON** | [Numer REGON] |

---

## II. IDENTYFIKACJA DZIEŁA

### 2.1 Tytuł dzieła

**Pełna nazwa:** Architektura sieci mesh 21 subsystemów do orkiestracji agentów AI w platformach medycznych SaaS z dynamicznym routingiem semantycznym i automatyczną weryfikacją compliance

**Skrócona nazwa:** System AMC Mesh / AMC LangChain Subsystem Mesh

**Nazwa kodowa:** 21-System Mesh Architecture

### 2.2 Rodzaj dzieła

Dzieło stanowi **program komputerowy** w rozumieniu art. 74 ustawy z dnia 4 lutego 1994 r. o prawie autorskim i prawach pokrewnych (Dz.U. z 2023 r. poz. 201 ze zm.), a w szczególności:
- Oprogramowanie systemowe (system runtime)
- Oprogramowanie aplikacyjne (agenci AI)
- Dokumentacja techniczna
- Schematy architektoniczne
- Bazy danych (konfiguracje, skill registry)

### 2.3 Data powstania

| Wersja | Data | Zakres |
|--------|------|--------|
| WAVE 1 (Core) | 2024 Q4-Q1 2025 | Podstawowa architektura, systemy 1-7 |
| WAVE 2 (Security/Compliance) | Q1-Q2 2025 | Systemy 8, 17, infrastruktura bezpieczeństwa |
| WAVE 3 (SEO/Growth) | Q2-Q3 2025 | Systemy 9, 12-15, 20 |
| WAVE 4 (Polish/Orchestration) | Q3-Q4 2025 | Systemy 11, 16, 18, 19, 21 |
| WAVE 5 (Integration) | Q1-Q2 2026 | Integracja, testy, dokumentacja patentowa |

**Data ukończenia:** 16 czerwca 2026

---

## III. SKŁAD DZIEŁA — KOMPONENTY PROGRAMISTYCZNE

### 3.1 Główne pliki programu

| Lp. | Plik | Język | Linie | Funkcja |
|-----|------|-------|-------|---------|
| 1 | `AMC_LangChain.py` | Python 3.12+ | 6000+ | Główny orchestrator, 21 subsystemów |
| 2 | `runtime/__init__.py` | Python | 145 | Interfejsy runtime, definicje klastrów |
| 3 | `runtime/configuration.py` | Python | 600+ | System konfiguracji hierarchicznej |
| 4 | `runtime/dependency_graph.py` | Python | 600+ | Graf zależności, zapobieganie cyklom |
| 5 | `runtime/events.py` | Python | 450+ | System eventów, walidacja zdarzeń |
| 6 | `runtime/interfaces.py` | Python | 700+ | Kontrakty międzysystemowe |
| 7 | `runtime/orchestration/` | Python | 800+ | Silnik orkiestracji sub-agentów |
| 8 | `runtime/execution/` | Python | 500+ | Pipeline wykonawczy 7 faz |
| 9 | `core/engine_outputs.py` | Python | 105 | Walidacja wyjść silników |
| 10 | `core/design_token_registry.py` | Python | 50+ | Rejestr tokenów projektowych |
| 11 | `core/utils.py` | Python | 150+ | Narzędzia pomocnicze |

### 3.2 Subsystemy (21 autonomicznych agentów)

| ID | Nazwa | Klaster | Pliki | Opis techniczny |
|----|-------|---------|-------|-----------------|
| S01 | Secure Tool Action Wrapping | Infrastructure | `infrastructure/safe_tools.py` | Sandboxowanie operacji systemowych |
| S02 | Dynamic Skill Registry | Cognitive | `skills/` | Rejestr umiejętności z embeddings 32D |
| S03 | Sub-Agent Orchestration Engine | Cognitive | `runtime/orchestration/` | Przypisywanie zadań z uwzględnieniem risk map |
| S04 | Structured Operation Logging | Infrastructure | `runtime/logging/` | Niepodważalny audit trail JSON |
| S05 | Validation Pipeline | Infrastructure | `runtime/validation/` | 5 bramek walidacyjnych |
| S06 | Standardized Prompt Templating | Cognitive | `runtime/agents/core/` | Normalizacja promptów CoT/ReACT |
| S07 | Persistent Memory & Context | Cognitive | `runtime/memory/` | Chroma vector store + logi |
| S08 | Security & Compliance | Security | `infrastructure/compliance.py` | PII scrubbing, GDPR/HIPAA |
| S09 | SEO Intelligence Engine | Growth | `growth/seo_engine.py` | Optymalizacja SEO medyczne |
| S10 | Core Web Vitals Optimizer | Infrastructure | `runtime/performance/` | Autonomiczna optymalizacja CWV |
| S11 | UX Polish & Microinteraction | Polish | `runtime/ux/` | Dopracowanie UI/UX |
| S12 | Conversion Rate Optimization | Growth | `growth/cro_system.py` | Optymalizacja konwersji |
| S13 | Content Quality & E-E-A-T | Growth | `growth/` | Weryfikacja treści medycznych |
| S14 | Structured Data Engine | Growth | `runtime/structured_data/` | Schema.org markup |
| S15 | Internal Linking Optimizer | Growth | `runtime/seo/` | Graf linków wewnętrznych |
| S16 | Visual & Brand Consistency | Polish | `core/design_token_registry.py` | Tokeny projektowe, kontrast |
| S17 | Accessibility Enforcement | Security/Polish | `polish/accessibility.py` | WCAG AAA enforcement |
| S18 | Analytics Intelligence | Infrastructure | `infrastructure/analytics_intel.py` | Analiza behawioralna |
| S19 | Deployment Intelligence | Infrastructure | `runtime/deployment/` | Canary releases, feature flags |
| S20 | Reputation & Trust Signals | Growth | `runtime/reputation/` | Zarządzanie zaufaniem |
| S21 | Final Polish Orchestrator | Orchestrator | `runtime/orchestration/` | Koordynacja finalnej fazy |

### 3.3 Kluczowe algorytmy i struktury danych

| Element | Opis | Lokalizacja |
|---------|------|-------------|
| Routing semantyczny | Cosine similarity, 32D embeddings, próg 0.11 | `AMC_LangChain.py:142-145` |
| Risk classification | Mapa ryzyka: low/medium/high/critical | `runtime/orchestration/` |
| 7-fazowy pipeline | Analyze→Prune→Upgrade→Optimize→Validate→Polish→Growth | `runtime/execution/` |
| PII scrubbing | 12+ pól medycznych, redakcja wrażliwych danych | `infrastructure/compliance.py` |
| Multi-provider LLM | Circuit breaker, rate limiting, fail-over | `AMC_LangChain.py:600-811` |
| Metrics collector | p50/p95/p99 latencies, request rates | `AMC_LangChain.py:294-588` |

### 3.4 Bazy danych i konfiguracje

| Plik | Format | Zawartość |
|------|--------|-----------|
| `skills/skills.json` | JSON | Rejestr umiejętności agentów |
| `skills/skill-to-system-map.json` | JSON | Mapowanie 21 systemów |
| `skills/allowed_commands.json` | JSON | Whitelist 24 komend |
| `runtime/config/production.py` | Python | Konfiguracja produkcyjna |
| `amc-memory/manifest.json` | JSON | Manifest podsystemu pamięci |

---

## IV. DOKUMENTACJA TECHNICZNA

### 4.1 Dokumenty architektoniczne

| Plik | Zawartość |
|------|-----------|
| `ARCHITECTURE.md` | Ogólna architektura systemu |
| `WAVE1_ARCHITECTURE.md` | Architektura fali 1 (Core) |
| `WAVE2_ARCHITECTURE.md` | Architektura fali 2 (Security) |
| `WAVE3_ARCHITECTURE.md` | Architektura fali 3 (SEO/Growth) |
| `WAVE4_ARCHITECTURE.md` | Architektura fali 4 (Polish) |
| `ORCHESTRATION_ARCHITECTURE.md` | Architektura orkiestracji |
| `EXECUTION_ARCHITECTURE.md` | Architektura wykonawcza |
| `KNOWLEDGE_ARCHITECTURE.md` | Architektura wiedzy |
| `MESH_EVOLUTION.md` | Ewolucja systemu mesh |

### 4.2 Dokumenty operacyjne

| Plik | Zawartość |
|------|-----------|
| `OPERATIONS_RUNBOOK.md` | Podręcznik operacyjny |
| `DEPLOYMENT_GUIDE.md` | Przewodnik wdrożeniowy |
| `API_REFERENCE.md` | Dokumentacja API |
| `TROUBLESHOOTING.md` | Rozwiązywanie problemów |

### 4.3 Dokumentacja patentowa (załączona)

| Plik | Zawartość |
|------|-----------|
| `patent-application/01-PODANIE.md` | Zgłoszenie wynalazku |
| `patent-application/02-OPIS-WYNALAZKU.md` | Opis wynalazku |
| `patent-application/03-ZASTRZEZENIA-PATENTOWE.md` | Zastrzeżenia patentowe (12 szt.) |
| `patent-application/04-SKROT-OPISU.md` | Streszczenie opisu |

---

## V. OGRANICZENIA I ZABEZPIECZENIA TECHNICZNE

### 5.1 Mechanizmy bezpieczeństwa zaimplementowane w kodzie

1. **PII Scrubbing** — automatyczna redakcja danych osobowych (PESEL, dane medyczne)
2. **Secret Guard** — maskowanie kluczy API i tokenów w logach
3. **Command Whitelist** — tylko 24 dozwolone komendy systemowe
4. **File Sandbox** — weryfikacja rozszerzeń, limit 2MB
5. **Rate Limiting** — token bucket, max 1 req/s domyślnie
6. **Circuit Breaker** — izolacja awarii providerów LLM
7. **Correlation IDs** — 12-znakowe UUID do śledzenia operacji
8. **Compliance Classes** — obligatoryjna klasyfikacja: standard/hipaa/gdpr

### 5.2 Systemy niepodlegające wyłączeniu (hard requirements)

- **System 8 (Security & Compliance)** — każda operacja przechodzi przez filtr bezpieczeństwa
- **System 17 (Accessibility Enforcement)** — każda operacja weryfikowana pod kątem WCAG AAA

---

## VI. PRAWA AUTORSKIE I WŁASNOŚĆ INTELEKTUALNA

### 6.1 Oświadczenie właściciela

Oświadczam, że:

1. **Jestem właścicielem** praw autorskich i majątkowych praw autorskich do opisanego powyżej dzieła (programu komputerowego "System AMC Mesh").

2. **Dzieło zostało stworzone** przez pracowników AMC Medical Platform sp. z o.o. w ramach stosunku pracy, przy wykorzystaniu środków i infrastruktury właściciela.

3. **Dzieło jest oryginalne** — nie narusza praw autorskich osób trzecich, nie zawiera kodu pochodzącego z projektów open-source bez odpowiednich licencji.

4. **Dzieło nie jest znane z druku** ani nie było publicznie używane przed dniem powstania niniejszej deklaracji w rozumieniu prawa wynalazczego.

5. **Wszystkie komponenty third-party** (np. LangChain, Chroma, Next.js) są używane zgodnie z ich licencjami open-source (Apache 2.0, MIT) i nie stanowią części objętej ochroną patentową.

### 6.2 Zastrzeżenia praw

| Rodzaj prawa | Zakres | Podstawa prawna |
|--------------|--------|-----------------|
| **Prawa autorskie** | Całość kodu źródłowego, dokumentacja | Art. 1 i 74 ustawy o prawie autorskim |
| **Prawo wynalazcze** | Architektura mesh, routing semantyczny, 7-fazowy pipeline | Ustawa z dnia 30 czerwca 2000 r. – Prawo wynalazcze |
| **Prawa z rejestracji własności przemysłowej** | Zgłoszenie patentowe w przygotowaniu | — |
| **Tajemnica przedsiębiorstwa** | Algorytmy routingowe, struktura embeddings | Art. 11 ustawy o zwalczaniu nieuczciwej konkurencji |

### 6.3 Licencjonowanie

| Komponent | Licencja wewnętrzna | Uwagi |
|-----------|---------------------|-------|
| Kod produkcyjny | Własność AMC Medical Platform | Dostęp tylko dla autoryzowanych deweloperów |
| Runtime API | Zamknięte | Licencjonowane osobno dla partnerów |
| Skill registry | Własność AMC | Zawiera know-how medyczne |
| Dokumentacja | Confidential | NDA wymagane dla dostępu |

---

## VII. WŁAŚCICIELE PRAW AUTORSKICH (TWÓRCY)

| Lp. | Imię i nazwisko | Udział | Zakres wkładu |
|-----|-----------------|--------|---------------|
| 1 | [Główny architekt] | 60% | Architektura mesh, routing semantyczny, System 1-7, 21 |
| 2 | [Współtwórca security] | 25% | System 8, 17, compliance, PII scrubbing |
| 3 | [Współtwórca growth] | 15% | System 9, 12-15, 20, SEO intelligence |

---

## VIII. OCHRONA PRZEMYSŁOWA

### 8.1 Zgłoszenie patentowe

| Element | Wartość |
|---------|---------|
| **Numer zgłoszenia** | UPRP/zgł. [do nadania] |
| **Data zgłoszenia** | [Planowana data] |
| **Tytuł wynalazku** | Architektura sieci mesh 21 subsystemów do orkiestracji agentów AI... |
| **Zastrzeżenia** | 12 zastrzeżeń patentowych (patrz załącznik 03-ZASTRZEZENIA-PATENTOWE.md) |
| **Klasy IPC** | G06F 15/177, G06F 16/901, G06F 21/62, G06Q 50/22 |

### 8.2 Uzyskiwanie prawa priorytetu

Planowane zgłoszenia w terminie 12 miesięcy od zgłoszenia polskiego:
- European Patent Office (EPO)
- USPTO (United States)
- JPO (Japan)

---

## IX. OŚWIADCZENIA I ZOBOWIĄZANIA

### 9.1 Oświadczenie o zgodności z prawem

Właściciel oświadcza, że:

1. Dzieło nie zawiera żadnych elementów, które naruszałyby prawa autorskie, patenty, znaki towarowe lub inne prawa własności intelektualnej osób trzecich.

2. Dzieło zostało stworzone zgodnie z przepisami prawa, w szczególności:
   - Ustawy o prawie autorskim i prawach pokrewnych
   - Ustawy o prawie wynalazczym
   - Ustawy o ochronie danych osobowych (RODO)
   - Ustawy o informacji w sektorze opieki zdrowotnej

3. Dzieło spełnia wymogi bezpieczeństwa dla systemów medycznych klasy SaaS, w tym:
   - Wymogi GDPR (ogólne rozporządzenie o ochronie danych)
   - Wymogi HIPAA (Health Insurance Portability and Accountability Act)
   - Standardy WCAG 2.1 Level AAA

### 9.2 Zobowiązanie do zachowania tajemnicy

Właściciel zobowiązuje się do zachowania w tajemnicy kluczowych elementów dzieła, w szczególności:
- Algorytmów routingu semantycznego
- Struktury wektorów embeddings (32D)
- Parametrów risk classification
- Mechanizmów PII scrubbing

---

## X. ZAŁĄCZNIKI

| Lp. | Załącznik | Opis |
|-----|-----------|------|
| 1 | `patent-application/` | Komplet dokumentacji patentowej |
| 2 | Lista plików źródłowych | Szczegółowy wykaz wszystkich plików .py, .ts, .json |
| 3 | Zrzuty ekranu/filmy | Dokumentacja działania systemu (opcjonalnie) |
| 4 | Świadectwa pracownicze | Potwierdzenie stosunku pracy twórców |
| 5 | Umowy o zachowaniu poufności (NDA) | Z osobami trzecimi mającymi dostęp do kodu |

---

## XI. REPREZENTACJA PRAWNA

| Element | Dane |
|---------|------|
| **Pełnomocnik do spraw własności intelektualnej** | [Imię i nazwisko / firma] |
| **Radca prawny / Patentowy** | [Imię i nazwisko] |
| **Kontakt** | [E-mail, telefon] |

---

## XII. DATA I PODPIS

**Miejsce:** Szczecin

**Data:** 16 czerwca 2026 r.

---

**Podpis właściciela / osoby upoważnionej:**

________________________________________

[Imię i nazwisko]
[Stanowisko]
AMC Medical Platform sp. z o.o.

---

## XIII. UWIERZYTELNIENIE

Niniejsza deklaracja została sporządzona w dwóch jednobrzmiących egzemplarzach, po jednym dla każdej ze stron.

**Oświadczam, że treść deklaracji jest zgodna ze stanem faktycznym i prawnym.**

---

*Dokument sporządzono zgodnie z:*
- *Ustawą z dnia 4 lutego 1994 r. o prawie autorskim i prawach pokrewnych*
- *Ustawą z dnia 30 czerwca 2000 r. – Prawo wynalazcze*
- *Ustawą z dnia 16 kwietnia 1993 r. o zwalczaniu nieuczciwej konkurencji*

---

## REGESTR ZMIAN

| Data | Wersja | Autor | Zmiany |
|------|--------|-------|--------|
| 2026-06-16 | 1.0 | AMC | Wersja pierwotna, kompletna deklaracja |

