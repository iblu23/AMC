# DOKUMENTACJA PATENTOWA - 21-SYSTEM MESH ARCHITECTURE

**Tytuł wynalazku:** Architektura sieci mesh 21 subsystemów do orkiestracji agentów AI w platformach medycznych SaaS z dynamicznym routingiem semantycznym i automatyczną weryfikacją compliance

---

## SPIS TREŚCI DOKUMENTACJI

| Lp. | Dokument | Opis | Ścieżka |
|-----|----------|------|---------|
| 1 | **Podanie (Formularz zgłoszenia)** | Oficjalny formularz UPRP z danymi zgłaszającego i wynalazców | `01-PODANIE.md` |
| 2 | **Opis wynalazku** | Szczegółowy opis ujawniający istotę wynalazku, stan wiedzy, sposób wykonania | `02-OPIS-WYNALAZKU.md` |
| 3 | **Zastrzeżenia patentowe** | 12 zastrzeżeń patentowych (niezależne i zależne) definiujących zakres ochrony | `03-ZASTRZEZENIA-PATENTOWE.md` |
| 4 | **Skrót opisu (Abstract)** | Streszczenie wynalazku w języku polskim dla publikacji | `04-SKROT-OPISU.md` |
| 5 | **Rysunki (diagramy tekstowe)** | 6 figur ASCII opisujących architekturę (podstawa dla grafika) | `05-RYSUNKI.md` |
| 6 | **Specyfikacja Figury 6** | Szczegółowa specyfikacja graficzna Figury 6 (piramida priorytetów) | `06-SPECYFIKACJA-FIGURA6.md` |
| 7 | **Instrukcja dla grafika** | Wytyczne techniczne dla grafika/rzecznika dot. przygotowania rysunków | `07-INSTRUKCJA-DLA-GRAFIKA.md` |

---

## INFORMACJE O WYNALAZKU

### Tytuł pełny:
Architektura sieci mesh 21 subsystemów do orkiestracji agentów AI w platformach medycznych SaaS z dynamicznym routingiem semantycznym i automatyczną weryfikacją compliance

### Tytuł skrócony (max 50 znaków):
System mesh orkiestracji 21 agentów AI dla medycyny

### Dziedzina techniki:
Informatyka, systemy agentowe, sztuczna inteligencja, systemy SaaS dla sektora medycznego

### Główne cechy wynalazku:

1. **Topologia mesh 21 subsystemów** - brak centralnego koordynatora (SPOF)
2. **Routing semantyczny** - oparty na embeddings (32-wymiarowe wektory) zamiast słów kluczowych
3. **Risk-aware delegation** - automatyczna klasyfikacja ryzyka (standard/hipaa/gdpr)
4. **7-fazowy pipeline** - Analyze → Prune → Upgrade → Optimize → Validate → Polish → Growth
5. **Compliance-by-design** - Systemy 8 (Security) i 17 (Accessibility) obligatoryjne
6. **Strukturalne logowanie** - niepodważalny audit trail z correlation ID
7. **Autonomiczna optymalizacja CWV** - LCP < 1.8s, CLS < 0.1, INP < 200ms

---

## WYMAGANE DANE DO UZUPEŁNIENIA

### W pliku `01-PODANIE.md` należy uzupełnić:

- [ ] **Dane zgłaszającego (podmiotu):**
  - Pełna nazwa firmy
  - Adres siedziby (ulica, kod, miasto)
  - NIP, REGON
  - Telefon, e-mail

- [ ] **Dane wynalazców (osób fizycznych):**
  - Imię i nazwisko
  - Adres zamieszkania
  - Udział procentowy w wynalazku
  - Oświadczenie o zgodzie na wymienienie w ogłoszeniu

- [ ] **Dane formalne:**
  - Data zgłoszenia
  - Numer priorytetu (jeśli dotyczy zgłoszenia zagranicznego)
  - Opłaty (kwoty)

---

## PRZYGOTOWANIE WŁAŚCIWYCH RYSUNKÓW GRAFICZNYCH

Plik `05-RYSUNKI.md` zawiera diagramy tekstowe (ASCII) które są podstawą do przygotowania właściwych rysunków graficznych w formacie wymaganym przez UPRP.

### Zalecenia dla grafika:

1. **Figura 1** (Topologia mesh) - diagram blokowy z 21 połączonymi systemami
   - Zalecany format: wektorowy (SVG) lub rastrowy 300 DPI
   - Kolory: S8 i S17 wyróżnione (np. na czerwono lub z ramką "REQUIRED")
   - Połączenia: linie dwukierunkowe między wszystkimi systemami

2. **Figura 2** (Routing semantyczny) - schemat przepływu danych
   - Bloki: Etap 1 → Etap 2 → ... → Etap 5
   - Tabela w środku: struktura Skill Registry
   - Parametry: wyróżnić _SEMANTIC_MIN_SCORE = 0.11

3. **Figura 3** (7-fazowy pipeline) - diagram sekwencyjny
   - 7 bloków w poziomie
   - Bramki walidacyjne: tabela pod diagramem
   - Strzałki: kierunek przepływu

4. **Figura 4** (Klasyfikacja ryzyka) - diagram stanów/decyzyjny
   - Trzy klasy: STANDARD, HIPAA, GDPR
   - Ścieżka wykonania dla HIPAA
   - Systemy mandatoryjne: wyróżnione

5. **Figura 5** (Logowanie strukturalne) - diagram przepływu + struktura JSON
   - Schemat logu JSON z podświetleniem correlation_id
   - Diagram łańcucha operacji (correlation chain)

6. **Figura 6** (Hierarchia priorytetów) - piramida/piramida warstwowa
   - Trzy poziomy: Accessibility & Safety → Trust & Clarity → Conversion & Visual
   - Systemy mandatoryjne na szczycie

### Format rysunków dla UPRP:
- Format: PDF (wektorowy) lub PNG/TIFF (300 DPI)
- Marginesy: min. 2 cm
- Numeracja: Fig. 1, Fig. 2, ... Fig. 6
- Legenda: pod każdym rysunkiem

---

## PRZEPISY STOSOWANE

Dokumentacja przygotowana zgodnie z:

1. **Ustawa z dnia 30 czerwca 2000 r. – Prawo wynalazcze** (Dz.U. z 2023 r. poz. 502 z późn. zm.)
   - Art. 24-37 (Zgłoszenie wynalazku)
   - Art. 32 (Opis wynalazku)
   - Art. 27-31 (Zastrzeżenia patentowe)

2. **Rozporządzenie Prezesa Rady Ministrów z dnia 11 kwietnia 2001 r.** (Dz.U. z 2001 r. Nr 47, poz. 517)
   - § 1-9 (Sposób składania dokumentów)
   - § 6 (Skrót opisu)
   - § 8 (Rysunki)

3. **Europejska Konwencja o Patentach (EPC)** - jako standard referencyjny

---

## NASTĘPNE KROKI PO PRZYGOTOWANIU DOKUMENTACJI

1. **Weryfikacja prawnicza** - konsultacja z rzecznikiem patentowym
2. **Przygotowanie rysunków graficznych** - na podstawie diagramów w pliku `05-RYSUNKI.md`
3. **Uzupełnienie danych formalnych** - w pliku `01-PODANIE.md`
4. **Wniosek o badanie nowości** - przygotowanie dokumentacji dla rzecznika
5. **Złożenie zgłoszenia** - osobiście w UPRP lub przez pełnomocnika (poleconym z potwierdzeniem odbioru)

---

## KONTAKT DO UPRP

**Urząd Patentowy Rzeczypospolitej Polskiej**  
ul. Niepodległości 188/192  
00-950 Warszawa  

- Tel.: +48 22 579 05 00
- E-mail: urzad@uprp.pl
- Strona: www.uprp.pl

---

## INFORMACJE O AUTORACH DOKUMENTACJI

Dokumentacja przygotowana przy użyciu systemu 21-System Mesh Architecture.  
Data przygotowania: 9 czerwca 2026 r.  
Wersja: 1.0 (do weryfikacji prawniczej)

---

*Wszelkie prawa zastrzeżone. Dokumentacja przeznaczona wyłącznie do celów zgłoszenia patentowego.*
