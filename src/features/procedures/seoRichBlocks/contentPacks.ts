/**
 * Default content-pack factories for the SEO Rich Block system.
 *
 * Each factory produces a locale-aware, modular, SEO-safe content pack
 * following the premium medical typography system and structure constraints.
 */

import type {
    SeoRichBlock,
    SeoRichContentPack,
    SectionHeadingBlock,
    SubsectionBlock,
    BodyParagraphBlock,
    TrustStatementBlock,
    BulletListBlock,
    KeywordsHintBlock,
    SpacerBlock,
} from './types';

// ---------------------------------------------------------------------------
// ID helpers
// ---------------------------------------------------------------------------

let blockCounter = 0;
function nextBlockId(): string {
    blockCounter += 1;
    return `seo-blk-${Date.now()}-${blockCounter}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Block builders (local shorthand — keeps factories readable)
// ---------------------------------------------------------------------------

function heading(
    order: number,
    heading: string,
    leadIn?: string,
    emoji?: SectionHeadingBlock['emoji']
): SectionHeadingBlock {
    return {
        id: nextBlockId(),
        type: 'section_heading',
        orderIndex: order,
        heading,
        leadIn,
        emoji,
    };
}

function sub(
    order: number,
    title: string,
    body: string,
    emoji?: SubsectionBlock['emoji']
): SubsectionBlock {
    return { id: nextBlockId(), type: 'subsection', orderIndex: order, title, body, emoji };
}

function para(
    order: number,
    content: string,
    emoji?: BodyParagraphBlock['emoji']
): BodyParagraphBlock {
    return { id: nextBlockId(), type: 'body_paragraph', orderIndex: order, content, emoji };
}

function trust(order: number, statement: string): TrustStatementBlock {
    return { id: nextBlockId(), type: 'trust_statement', orderIndex: order, statement };
}

function bullets(
    order: number,
    items: string[],
    listHeading?: string,
    openStyle?: boolean
): BulletListBlock {
    return {
        id: nextBlockId(),
        type: 'bullet_list',
        orderIndex: order,
        items,
        heading: listHeading,
        openStyle,
    };
}

function keywords(order: number, kws: string[]): KeywordsHintBlock {
    return { id: nextBlockId(), type: 'keywords_hint', orderIndex: order, keywords: kws };
}

function spacer(order: number): SpacerBlock {
    return { id: nextBlockId(), type: 'spacer', orderIndex: order };
}

// ---------------------------------------------------------------------------
// Default medical luxury content pack (English)
// ---------------------------------------------------------------------------

function defaultBlocksEn(): SeoRichBlock[] {
    let o = 0;
    return [
        // SEO keywords hint (editor-only, not rendered publicly)
        keywords(o++, [
            'comprehensive health assessment',
            'physician-led evaluation',
            'advanced diagnostics',
            'personalized care plan',
            'integrated health management',
            'premium medical experience',
            'evidence-based treatment',
        ]),

        // ── Section 1: Initial Consultation ──────────────────────────
        heading(
            o++,
            'Initial Consultation',
            'A physician-led evaluation providing a detailed health profile, risk assessment, and goal alignment.',
            '🩺'
        ),

        para(
            o++,
            'Every comprehensive health assessment begins with a thorough, physician-led evaluation. During this personalized session, your medical team reviews your complete health history, conducts targeted examinations, and identifies individual risk factors to establish a clear baseline for your care journey.'
        ),

        trust(
            o++,
            'All evaluations follow evidence-based clinical protocols and international standards of care.'
        ),

        spacer(o++),

        sub(
            o++,
            'Key Metrics and Data Capture',
            'During the initial consultation, essential measurements are captured to inform every subsequent step of your personalized care plan. These include vital signs, body composition analysis, cardiovascular markers, and metabolic panels — each selected for clinical relevance and integrated into a cohesive diagnostic picture.'
        ),

        bullets(o++, [
            'Vital signs and cardiovascular baseline',
            'Body composition and metabolic panel',
            'Risk-factor screening and family health history',
            'Goal-aligned planning metrics',
        ]),

        spacer(o++),

        // ── Section 2: Advanced Diagnostics ──────────────────────────
        heading(
            o++,
            'Advanced Diagnostics',
            'State-of-the-art imaging, laboratory analysis, and AI-supported interpretation for precision medicine.',
            '🔬'
        ),

        para(
            o++,
            'Our advanced diagnostic suite integrates high-resolution imaging, comprehensive laboratory analysis, and AI-supported interpretation to deliver an evidence-based clinical picture with exceptional precision. Each modality is selected to complement the others, ensuring that no clinically significant detail is overlooked.'
        ),

        trust(
            o++,
            'Diagnostic workflows are calibrated for accuracy, reproducibility, and compliance with professional standards.'
        ),

        spacer(o++),

        sub(
            o++,
            'Diagnostic Modalities',
            'The diagnostic programme incorporates MRI, CT, ultrasound, and advanced blood-panel analytics. AI-assisted interpretation provides a secondary analytical layer, identifying patterns that further refine the clinical assessment and support evidence-based decision-making.'
        ),

        bullets(
            o++,
            [
                'High-resolution MRI and CT imaging',
                'Comprehensive blood-panel analytics',
                'AI-assisted pattern recognition and reporting',
                'Integrated cross-modality assessment',
            ],
            'Core diagnostic capabilities'
        ),

        spacer(o++),

        // ── Section 3: Personalized Care Plan ────────────────────────
        heading(
            o++,
            'Personalized Care Plan',
            'Tailored recommendations integrated with your lifestyle, goals, and risk profile.',
            '✨'
        ),

        para(
            o++,
            'Based on the findings from your comprehensive assessment and advanced diagnostics, your medical team formulates a fully personalized care plan. This evidence-based plan integrates your lifestyle preferences, health goals, and individual risk profile into a cohesive, actionable roadmap for improved well-being.'
        ),

        trust(
            o++,
            'Treatment recommendations acknowledge individual variability and are designed to be discussed during a dedicated consultation.'
        ),

        spacer(o++),

        sub(
            o++,
            'Treatment Pathways',
            'Potential treatment options are presented with clear rationale, sequencing, and expected outcomes. Each pathway is tailored to your unique profile, emphasizing an integrated approach that coordinates medical, nutritional, and lifestyle interventions for lasting results.',
            '🛡️'
        ),

        bullets(
            o++,
            [
                'Procedure options with evidence-based rationale',
                'Sequenced intervention planning',
                'Nutritional and lifestyle integration',
                'Anticipated outcomes with variability considerations',
            ],
            'Pathway components',
            true
        ),

        spacer(o++),

        sub(
            o++,
            'Follow-Up and Monitoring',
            'A structured follow-up cadence ensures continuous alignment with your health goals. Monitoring criteria, key metrics, and adjustment thresholds are defined at the outset, providing transparent accountability and enabling proactive plan refinement as your progress evolves.'
        ),

        bullets(o++, [
            'Scheduled review cadence and milestone tracking',
            'Defined adjustment criteria and thresholds',
            'Ongoing physician-led reassessment',
            'Progress reporting with measurable outcomes',
        ]),

        spacer(o++),

        // ── Section 4: Quality & Safety ──────────────────────────────
        heading(
            o++,
            'Quality and Safety Assurance',
            'Professional standards, accreditation, and patient safety at every stage.'
        ),

        para(
            o++,
            'Patient safety and clinical quality are the foundation of every interaction. Our facility maintains rigorous accreditation standards, employs validated clinical protocols, and conducts continuous quality audits to ensure that your experience meets the highest professional benchmarks.'
        ),

        trust(
            o++,
            'Accredited facility with comprehensive quality management and patient safety governance.'
        ),
        trust(
            o++,
            'All clinical outcomes are monitored and reported in accordance with regulatory requirements.'
        ),
    ];
}

// ---------------------------------------------------------------------------
// Default medical luxury content pack (Polish)
// ---------------------------------------------------------------------------

function defaultBlocksPl(): SeoRichBlock[] {
    let o = 0;
    return [
        keywords(o++, [
            'kompleksowa ocena zdrowia',
            'konsultacja lekarska',
            'zaawansowana diagnostyka',
            'spersonalizowany plan leczenia',
            'zintegrowane zarządzanie zdrowiem',
            'premium doświadczenie medyczne',
            'leczenie oparte na dowodach',
        ]),

        heading(
            o++,
            'Konsultacja Wstępna',
            'Ocena prowadzona przez lekarza obejmująca szczegółowy profil zdrowotny, ocenę ryzyka i ustalenie celów.',
            '🩺'
        ),

        para(
            o++,
            'Każda kompleksowa ocena zdrowia rozpoczyna się od dokładnej konsultacji lekarskiej. Podczas spersonalizowanej sesji zespół medyczny analizuje pełną historię zdrowia, przeprowadza ukierunkowane badania i identyfikuje indywidualne czynniki ryzyka, tworząc solidną podstawę dalszej opieki.'
        ),

        trust(
            o++,
            'Wszystkie oceny przebiegają zgodnie z protokołami klinicznymi opartymi na dowodach i międzynarodowymi standardami opieki.'
        ),

        spacer(o++),

        sub(
            o++,
            'Kluczowe Pomiary i Zbieranie Danych',
            'Podczas konsultacji wstępnej rejestrowane są istotne parametry wpływające na każdy kolejny etap spersonalizowanego planu opieki — parametry życiowe, analiza składu ciała, markery sercowo-naczyniowe i panele metaboliczne.'
        ),

        bullets(o++, [
            'Parametry życiowe i bazowe wskaźniki sercowo-naczyniowe',
            'Skład ciała i panel metaboliczny',
            'Screening czynników ryzyka i historia zdrowia rodzinnego',
            'Metryki planowania zorientowanego na cel',
        ]),

        spacer(o++),

        heading(
            o++,
            'Zaawansowana Diagnostyka',
            'Najnowocześniejsze obrazowanie, analiza laboratoryjna i interpretacja wspierana przez AI.',
            '🔬'
        ),

        para(
            o++,
            'Nasz zaawansowany pakiet diagnostyczny integruje obrazowanie wysokiej rozdzielczości, kompleksową analitykę laboratoryjną i interpretację wspieraną przez sztuczną inteligencję, dostarczając obraz kliniczny oparty na dowodach z wyjątkową precyzją.'
        ),

        trust(
            o++,
            'Procedury diagnostyczne są kalibrowane pod kątem dokładności, powtarzalności i zgodności ze standardami zawodowymi.'
        ),

        spacer(o++),

        sub(
            o++,
            'Modalności Diagnostyczne',
            'Program diagnostyczny obejmuje MRI, CT, USG oraz zaawansowaną analitykę paneli krwi. Interpretacja wspierana przez AI zapewnia dodatkową warstwę analityczną, identyfikując wzorce wspierające podejmowanie decyzji klinicznych opartych na dowodach.'
        ),

        bullets(
            o++,
            [
                'Obrazowanie MRI i CT wysokiej rozdzielczości',
                'Kompleksowa analityka paneli krwi',
                'Rozpoznawanie wzorców wspierane przez AI',
                'Zintegrowana ocena międzymodalnościowa',
            ],
            'Kluczowe możliwości diagnostyczne'
        ),

        spacer(o++),

        heading(
            o++,
            'Spersonalizowany Plan Opieki',
            'Dostosowane rekomendacje zintegrowane ze stylem życia, celami i profilem ryzyka pacjenta.',
            '✨'
        ),

        para(
            o++,
            'Na podstawie wyników kompleksowej oceny i zaawansowanej diagnostyki zespół medyczny opracowuje w pełni spersonalizowany plan opieki. Plan oparty na dowodach integruje preferencje dotyczące stylu życia, cele zdrowotne i indywidualny profil ryzyka w spójną, możliwą do realizacji strategię poprawy samopoczucia.'
        ),

        trust(
            o++,
            'Rekomendacje leczenia uwzględniają indywidualną zmienność i są omawiane podczas dedykowanej konsultacji.'
        ),

        spacer(o++),

        sub(
            o++,
            'Ścieżki Leczenia',
            'Potencjalne opcje leczenia są prezentowane z jasnym uzasadnieniem, sekwencjonowaniem i oczekiwanymi wynikami. Każda ścieżka jest dostosowana do unikalnego profilu pacjenta, z naciskiem na zintegrowane podejście koordynujące interwencje medyczne, żywieniowe i dotyczące stylu życia.',
            '🛡️'
        ),

        bullets(
            o++,
            [
                'Opcje proceduralne z uzasadnieniem opartym na dowodach',
                'Planowanie sekwencji interwencji',
                "Integracja żywieniowa i lifestyle'owa",
                'Przewidywane wyniki z uwzględnieniem zmienności',
            ],
            'Elementy ścieżki',
            true
        ),

        spacer(o++),

        sub(
            o++,
            'Obserwacja i Monitorowanie',
            'Ustrukturyzowana kadencja wizyt kontrolnych zapewnia ciągłą zgodność z celami zdrowotnymi pacjenta. Kryteria monitorowania, kluczowe wskaźniki i progi dostosowania są definiowane od początku.'
        ),

        bullets(o++, [
            'Zaplanowane przeglądy i śledzenie kamieni milowych',
            'Zdefiniowane kryteria korekty i progi',
            'Ciągła reasesacja prowadzona przez lekarza',
            'Raportowanie postępów z mierzalnymi wynikami',
        ]),

        spacer(o++),

        heading(
            o++,
            'Jakość i Bezpieczeństwo',
            'Standardy zawodowe, akredytacja i bezpieczeństwo pacjenta na każdym etapie.'
        ),

        para(
            o++,
            'Bezpieczeństwo pacjenta i jakość kliniczna stanowią fundament każdej interakcji. Nasza placówka utrzymuje rygorystyczne standardy akredytacyjne, stosuje zwalidowane protokoły kliniczne i prowadzi ciągłe audyty jakości.'
        ),

        trust(
            o++,
            'Akredytowana placówka z kompleksowym zarządzaniem jakością i nadzorem nad bezpieczeństwem pacjentów.'
        ),
        trust(
            o++,
            'Wszystkie wyniki kliniczne są monitorowane i raportowane zgodnie z wymogami regulacyjnymi.'
        ),
    ];
}

// ---------------------------------------------------------------------------
// Default medical luxury content pack (German)
// ---------------------------------------------------------------------------

function defaultBlocksDe(): SeoRichBlock[] {
    let o = 0;
    return [
        keywords(o++, [
            'umfassende Gesundheitsbewertung',
            'ärztliche Beratung',
            'fortschrittliche Diagnostik',
            'personalisierter Behandlungsplan',
            'integriertes Gesundheitsmanagement',
            'Premium-Medizinerlebnis',
            'evidenzbasierte Behandlung',
        ]),

        heading(
            o++,
            'Erstberatung',
            'Eine ärztlich geleitete Evaluation mit detailliertem Gesundheitsprofil, Risikobewertung und Zielabstimmung.',
            '🩺'
        ),

        para(
            o++,
            'Jede umfassende Gesundheitsbewertung beginnt mit einer gründlichen, ärztlich geleiteten Evaluation. In dieser personalisierten Sitzung überprüft Ihr medizinisches Team Ihre vollständige Gesundheitsgeschichte, führt gezielte Untersuchungen durch und identifiziert individuelle Risikofaktoren.'
        ),

        trust(
            o++,
            'Alle Evaluationen folgen evidenzbasierten klinischen Protokollen und internationalen Versorgungsstandards.'
        ),

        spacer(o++),

        sub(
            o++,
            'Schlüsselkennzahlen und Datenerfassung',
            'Während der Erstberatung werden wesentliche Messwerte erfasst, die jeden weiteren Schritt Ihres personalisierten Behandlungsplans informieren — Vitalzeichen, Körperzusammensetzungsanalyse, kardiovaskuläre Marker und Stoffwechselpanels.'
        ),

        bullets(o++, [
            'Vitalzeichen und kardiovaskuläre Basisdaten',
            'Körperzusammensetzung und Stoffwechselpanel',
            'Risikofaktor-Screening und Familiengesundheitsgeschichte',
            'Zielorientierte Planungsmetriken',
        ]),

        spacer(o++),

        heading(
            o++,
            'Fortschrittliche Diagnostik',
            'Modernste Bildgebung, Laboranalyse und KI-gestützte Interpretation für Präzisionsmedizin.',
            '🔬'
        ),

        para(
            o++,
            'Unsere fortschrittliche Diagnostik-Suite integriert hochauflösende Bildgebung, umfassende Laboranalytik und KI-gestützte Interpretation, um ein evidenzbasiertes klinisches Bild mit außergewöhnlicher Präzision zu liefern.'
        ),

        trust(
            o++,
            'Diagnostische Abläufe sind auf Genauigkeit, Reproduzierbarkeit und Einhaltung professioneller Standards kalibriert.'
        ),

        spacer(o++),

        sub(
            o++,
            'Diagnostische Modalitäten',
            'Das Diagnostikprogramm umfasst MRT, CT, Ultraschall und fortschrittliche Blutpanel-Analytik. KI-gestützte Interpretation bietet eine zusätzliche analytische Ebene zur Unterstützung evidenzbasierter klinischer Entscheidungsfindung.'
        ),

        bullets(
            o++,
            [
                'Hochauflösendes MRT und CT',
                'Umfassende Blutpanel-Analytik',
                'KI-gestützte Mustererkennung und Berichterstattung',
                'Integrierte modalitätsübergreifende Bewertung',
            ],
            'Diagnostische Kernfähigkeiten'
        ),

        spacer(o++),

        heading(
            o++,
            'Personalisierter Behandlungsplan',
            'Maßgeschneiderte Empfehlungen, integriert mit Ihrem Lebensstil, Ihren Zielen und Ihrem Risikoprofil.',
            '✨'
        ),

        para(
            o++,
            'Basierend auf den Ergebnissen Ihrer umfassenden Bewertung und fortschrittlichen Diagnostik erstellt Ihr medizinisches Team einen vollständig personalisierten Behandlungsplan. Dieser evidenzbasierte Plan integriert Ihre Lebensstilpräferenzen, Gesundheitsziele und Ihr individuelles Risikoprofil in einen kohärenten, umsetzbaren Plan.'
        ),

        trust(
            o++,
            'Behandlungsempfehlungen berücksichtigen individuelle Variabilität und werden in einer dedizierten Beratung besprochen.'
        ),

        spacer(o++),

        sub(
            o++,
            'Behandlungspfade',
            'Potenzielle Behandlungsoptionen werden mit klarer Begründung, Sequenzierung und erwarteten Ergebnissen präsentiert. Jeder Pfad ist auf Ihr einzigartiges Profil zugeschnitten.',
            '🛡️'
        ),

        bullets(
            o++,
            [
                'Verfahrensoptionen mit evidenzbasierter Begründung',
                'Sequenzierte Interventionsplanung',
                'Integration von Ernährung und Lebensstil',
                'Erwartete Ergebnisse mit Variabilitätsüberlegungen',
            ],
            'Pfad-Komponenten',
            true
        ),

        spacer(o++),

        sub(
            o++,
            'Nachsorge und Monitoring',
            'Ein strukturierter Nachsorge-Rhythmus gewährleistet die kontinuierliche Ausrichtung auf Ihre Gesundheitsziele. Überwachungskriterien, Schlüsselkennzahlen und Anpassungsschwellen werden von Beginn an definiert.'
        ),

        bullets(o++, [
            'Geplante Überprüfungen und Meilenstein-Tracking',
            'Definierte Anpassungskriterien und Schwellenwerte',
            'Fortlaufende ärztliche Neubewertung',
            'Fortschrittsberichte mit messbaren Ergebnissen',
        ]),

        spacer(o++),

        heading(
            o++,
            'Qualität und Sicherheit',
            'Professionelle Standards, Akkreditierung und Patientensicherheit in jeder Phase.'
        ),

        para(
            o++,
            'Patientensicherheit und klinische Qualität bilden das Fundament jeder Interaktion. Unsere Einrichtung hält strenge Akkreditierungsstandards ein, verwendet validierte klinische Protokolle und führt kontinuierliche Qualitätsaudits durch.'
        ),

        trust(
            o++,
            'Akkreditierte Einrichtung mit umfassendem Qualitätsmanagement und Patientensicherheitsgovernance.'
        ),
        trust(
            o++,
            'Alle klinischen Ergebnisse werden gemäß regulatorischen Anforderungen überwacht und berichtet.'
        ),
    ];
}

// ---------------------------------------------------------------------------
// Pack factory
// ---------------------------------------------------------------------------

const LOCALE_FACTORIES: Record<'pl' | 'en' | 'de', () => SeoRichBlock[]> = {
    en: defaultBlocksEn,
    pl: defaultBlocksPl,
    de: defaultBlocksDe,
};

/**
 * Build a ready-to-use SEO rich content pack for a procedure treatment.
 *
 * @param locale - Target locale (pl | en | de)
 * @param label  - Human-readable pack label for the editor UI
 */
export function buildDefaultSeoRichContentPack(
    locale: 'pl' | 'en' | 'de',
    label = 'Premium Medical Experience'
): SeoRichContentPack {
    const factory = LOCALE_FACTORIES[locale] ?? LOCALE_FACTORIES.en;
    return {
        id: `seo-pack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        locale,
        version: 1,
        blocks: factory(),
    };
}

/**
 * Build an empty content pack that editors can populate manually.
 */
export function buildEmptySeoRichContentPack(
    locale: 'pl' | 'en' | 'de',
    label = 'Custom Content Pack'
): SeoRichContentPack {
    return {
        id: `seo-pack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        locale,
        version: 1,
        blocks: [],
    };
}
