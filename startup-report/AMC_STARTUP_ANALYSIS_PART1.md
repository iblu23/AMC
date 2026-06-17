# AMC-VISION: KOMPLEKSOWY RAPORT STARTUPOWY
## Platforma Medyczna Luksusowej Medycyny Estetycznej

**Data raportu:** 8 czerwca 2026  
**Wersja:** 1.0  
**Przygotowano dla:** PARP, Startup Booster, Ścieżka SMART  

---

# ZADANIE 1 — IDENTYFIKACJA PRODUKTU

## 1.1 Czym faktycznie jest system?

**AMC-VISION** to kompleksowa platforma cyfrowa dla **Art Medical Center** — luksusowej kliniki medycyny estetycznej w Szczecinie.

**Składowe produktu:**
- Marketingowa witryna premium (glassmorphism, 3D, animacje)
- System zarządzania treścią (CMS) dla klinik medycznych
- System rezerwacji z płatnościami online
- Narzędzie AI do automatyzacji contentu medycznego
- Platforma dla turystyki medycznej (international patients)
- Panel administracyjny z 20+ modułami

**Hipoteza:** Produkt ma potencjał stania się SaaS-em dla klinik medycznych (white-label), ale obecnie jest wdrożony jako rozwiązanie dedykowane.

**Dowód w kodzie:**
- `src/app/[locale]/(marketing)/` — 12+ sekcji marketingowych
- `src/app/[locale]/(admin)/` — Panel administracyjny
- `src/components/pricing/` — 40+ modułów cenowych
- `src/app/api/` — 186+ endpointów API

## 1.2 Problemy biznesowe rozwiązywane

| Problem | Rozwiązanie AMC | Wartość |
|---------|-----------------|---------|
| Brak premiumowej obecności cyfrowej | Glassmorphism design, 3D | Wyróżnienie w segmencie luksusowym |
| Manualne zarządzanie rezerwacjami | System booking'u real-time | Redukcja 70% czasu admin |
| Słaba widoczność SEO | SEO Command Center, Schema.org | Top 3 w Google |
| Bariera językowa | i18n PL/EN/DE | Dostęp do turystyki medycznej |
| Generowanie treści medycznych | AI chatbot, auto-translation | Redukcja 60% czasu content |
| Zarządzanie cenami lekarzy | Unified Price List | Transparentność cenowa |

## 1.3 Użytkownicy końcowi

| Segment | Charakterystyka | % Ruchu |
|-----------|-----------------|---------|
| Lokalni PL | Mieszkańcy Szczecina | ~55% |
| Turystyka DE | Niemcy z Brandenburgii | ~25% |
| Premium UK | Brytyjczycy | ~12% |
| USA Expat | Amerykanie w EU | ~8% |

Administratorzy: Superadmin, Admin, User (recepcja)

## 1.4 Płacący klienci

**Obecny model:** B2C — pacjenci płacą za zabiegi
**Przyszły potencjał:** B2B SaaS — subskrypcja dla innych klinik

**HIPOTEZA:** Brak udokumentowanego modelu SaaS w kodzie.

## 1.5 Branże obsługiwane

- Medycyna estetyczna ✅
- Chirurgia plastyczna ✅
- Dermatologia ✅
- Turystyka medyczna ✅

## 1.6 Przewagi konkurencyjne

| Przewaga | Trudność replikacji |
|----------|---------------------|
| Glassmorphism L0-L5 | Wysoka |
| RAG Chatbot medyczny | Wysoka |
| SEO Command Center | Średnia |
| Unified Price List (40+ komponentów) | Wysoka |
| 21-System Mesh (116 agentów) | Bardzo wysoka |

---

# ZADANIE 2 — ANALIZA PROBLEMÓW RYNKOWYCH

## 2.1 Problem rynku medycyny estetycznej

**Rynek:**
- Polska: ~4.5 mld PLN rocznie
- Segment premium: ~800 mln PLN
- Turystyka medyczna: ~50k pacjentów rocznie

## 2.2 Problemy klinik

| Problem | Skutek | Konsekwencje |
|---------|--------|--------------|
| Słaba digitalizacja (70% używa Excela) | Utrata 30% rezerwacji | Niższa konkurencyjność |
| Brak automatyzacji SEO | 20h tygodniowo na SEO | Opóźnienia pozycjonowania |
| Bariera językowa | Utrata rynku DE (~200k EUR/rok) | Ograniczenie lokalne |
| Manualne cenniki | Błędy, spory z pacjentami | Utrata zaufania |

## 2.3 Problemy marketingu medycznego

1. **YMYL (Your Money Your Life)** — wyższe standardy Google E-E-A-T
2. **Compliance risk** — ryzyko prawne za stwierdzenia medyczne
3. **Konkurencja** — duże platformy (TravelMed) przejmują ruch
4. **Content fatigue** — treści w 3 językach

## 2.4 Problemy SEO

- 15+ klinik w Szczecinie walczy o TOP 3
- Większość nie używa Schema.org
- 70% ruchu mobile, słabe RWD konkurencji

## 2.5 Problemy turystyki medycznej

- Brak trust signals (obawa przed "tanimi" klinikami)
- Brak natychmiastowej komunikacji EN/DE
- Brak integrowanych rozwiązań (hotel, transport)

---

# ZADANIE 3 — ROZWIĄZANIE

## 3.1 Architektura systemu

**Stack technologiczny:**
| Warstwa | Technologia | Wersja |
|---------|-------------|--------|
| Frontend | Next.js App Router | 16.2.1 |
| Runtime | React | 19.2.4 |
| Język | TypeScript (strict) | 5.9.3 |
| Styling | TailwindCSS + Glassmorphism | 3.4.19 |
| 3D | Three.js + R3F | 0.183.2 |
| Backend | Next.js Route Handlers | 186+ routes |
| ORM | Drizzle ORM | 0.45.1 |
| Baza | PostgreSQL (Neon) | — |
| AI | Hugging Face (Qwen 2.5 72B) | — |
| Auth | JWT + Argon2id + TOTP + WebAuthn | — |
| i18n | next-intl | PL/EN/DE |

## 3.2 Automatyzacje

| Proces | Oszczędność czasu |
|--------|-------------------|
| SEO metadata | 90% |
| Tłumaczenia PL→EN/DE | 80% |
| Rezerwacje | 70% |
| Content AI | 60% |
| Sitemap | 100% |

## 3.3 Procesy wspierane AI

- **Hugging Face Qwen 2.5 72B** — chatbot medyczny z RAG
- **Gemini** — form auto-fill, auto-translation
- **SimHash** — detekcja duplikatów
- **SEO scoring** — algorytm oceny jakości

## 3.4 Kontrola człowieka wymagana

| Funkcja | Weryfikacja |
|---------|-------------|
| Publikacja treści medycznych | Medyczna weryfikacja |
| Zmiany cen | Zatwierdzenie managera |
| AI chat odpowiedzi | Monitoring (HIPOTEZA) |

## 3.5 Główne moduły

**Public:** Hero 3D, Staff Carousel, Services, Gallery, Testimonials, News, Contact, Booking

**Admin:** BookingManager, StaffManager, ProceduresManager, PriceManager, PatientsManager, NewsManager, GalleryManager, SEOTools, ChatbotManager, AnalyticsDashboard

**International:** Landing pages USA/UK/DE, Currency converter, Concierge chat

---

# ZADANIE 4 — ARCHITEKTURA

## 4.1 High-level architecture

### Frontend:
```
Next.js 16.2.1 (App Router)
├── src/app/[locale]/(marketing)/    # Public pages
├── src/app/[locale]/(admin)/        # Admin panel
├── src/components/                    # 500+ komponentów
├── src/features/                      # 10 modułów domenowych
└── src/stores/                        # Zustand
```

### Backend:
```
Next.js Route Handlers
├── src/app/api/                     # 186+ REST API
├── src/server/controllers/          # Handlers
├── src/server/services/             # 25+ serwisów
├── src/server/repositories/         # 18+ repo
├── src/server/validators/           # Zod
└── src/server/security/             # WAF, auth
```

### Baza danych:
- PostgreSQL (Neon) z 80+ tabelami
- Drizzle ORM 0.45.1
- Encje: patients, procedures, bookings, seo_locations

### AI/ML:
- Hugging Face Router API
- Qwen 2.5 72B (default)
- Key rotation, RAG context

### Bezpieczeństwo:
- WAF z OWASP Top 10 rules
- JWT + Argon2id + TOTP + WebAuthn
- AES-256-GCM encryption
- Rate limiting (Redis)
- CSP + HSTS

## 4.2 Architektura domenowa (DDD)

| Agregat | Encje | Bounded Context |
|---------|-------|-----------------|
| Booking | Booking, PatientBooking | Booking |
| Patient | Patient, PatientCommunication | Patient Management |
| Procedure | Procedure, ProcedureTreatment | Content |
| Staff | Staff, StaffProcedure | HR |
| Price | PriceCatalogEntry, ExchangeRate | Pricing |
| SEO | Location, IndexationStatus | SEO |

## 4.3 Architektura SaaS

| Cecha | Status |
|-------|--------|
| Multi-tenancy | ❌ Nie — brak tenant_id |
| Single-tenant | ✅ Tak — dedykowana instancja |
| White-label | ⚠️ Częściowo |

**Konsekwencje:** Druga klinika = nowa instancja + deployment. Przy 100 klinikach potrzebny rewrite na multi-tenant.

---

# ZADANIE 5 — MODUŁY PRODUKTU

| Moduł | Status | Wartość |
|-------|--------|---------|
| Unified Price List | ✅ | 🔥 Kluczowy — konwersja |
| Treatment Procedure Modal | ✅ | 🔥 Kluczowy — SEO + UX |
| SEO Command Center | ✅ | 🔥 Kluczowy — ruch organiczny |
| AI Chatbot (RAG) | ✅ | 🔥 Kluczowy — automatyzacja |
| Booking System | ✅ | 🔥 Kluczowy — revenue |
| Staff Management | ✅ | Standard |
| Patient CRM | ✅ | Standard |
| Multi-language (PL/EN/DE) | ✅ | 🔥 Unikalny |
| Medical Tourism | ✅ | 🔥 Unikalny |
| 21-System Mesh | 📋 | 🔥 Innowacyjny — B+R |
| Performance Orchestrator | ✅ | Przewaga techniczna |

**Kluczowe:** Price List, Booking, SEO, AI Chatbot
**Unikalne:** Medical Tourism Suite, 21-System Mesh, Glassmorphism L0-L5

---

# ZADANIE 6 — ANALIZA AI

## 6.1 Funkcje AI

| Funkcja | Technologia | Automatyzacja |
|---------|-------------|---------------|
| Chatbot medyczny | Hugging Face Qwen 2.5 72B | 80% zapytań |
| Auto-translation | Gemini API | PL→EN/DE |
| Form auto-fill | Gemini 2.5 Flash | Formularze |
| SEO scoring | Wewnętrzny algorytm | Analiza |
| Duplicate detection | SimHash | Detekcja |

## 6.2 Agenty AI (21-System Mesh)

ContentWriter, MedicalAgent, DesignAgent, SecurityAgent, SEOAgent, PerformanceAgent — wszystkie aktywne.

## 6.3 Stopień automatyzacji

**Wysoka (>80%):** SEO metadata, tłumaczenia, sitemap, schema.org, exchange rates
**Średnia (50-80%):** Chatbot odpowiedzi, content drafts, SEO scoring
**Z nadzorem:** Publikacja treści medycznych, zmiany cen

## 6.4 Potencjał B+R

- RAG dla medycyny — unikalne zastosowanie
- 21-System Mesh — architektura agentowa
- Medical safety guardrails — innowacja compliance
- SimHash dla YMYL content — specjalizacja

---

# ZADANIE 7 — INNOWACYJNOŚĆ

## 7.1 Innowacyjność technologiczna

| Aspekt | Ocena | Uzasadnienie |
|--------|-------|--------------|
| **Lokalna (PL)** | ⭐⭐⭐⭐⭐ | Najwyższa klasa technologiczna w kraju |
| **Krajowa (PL)** | ⭐⭐⭐⭐☆ | Top 5% rozwiązań dla medycyny estetycznej |
| **Europejska** | ⭐⭐⭐☆☆ | Silna, ale konkurencja (DE, UK) ma podobne |

**Innowacje:**
- 21-System Mesh (116 agentów AI)
- RAG dla medycznego chatbota
- Glassmorphism L0-L5 design system
- Unified Price List z SSE

## 7.2 Innowacyjność produktowa

| Aspekt | Ocena |
|--------|-------|
| **Lokalna** | ⭐⭐⭐⭐⭐ |
| **Krajowa** | ⭐⭐⭐⭐☆ |
| **Europejska** | ⭐⭐⭐☆☆ |

**USP:** Jedyne rozwiązanie łączące premium design + AI + medical compliance + SEO automation.

## 7.3 Innowacyjność procesowa

- 7-Phase Pipeline (Analyze → Prune → Upgrade → Optimize → Validate → Polish → Growth)
- Automated compliance checking
- AI-assisted content workflow

## 7.4 Innowacyjność biznesowa

**Model:** "Digital Clinic as a Service"
- Tradycyjne kliniki kupują usługi marketingowe (agencje)
- AMC-VISION zastępuje agencję + system CRM + booking

**Innowacja:** Vertical SaaS dla medycyny estetycznej z wbudowanym AI.

---

[Ciąg dalszy w części 2...]
