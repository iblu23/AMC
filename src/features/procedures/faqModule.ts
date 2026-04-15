import type { JsonLd } from '@/lib/medicalSchema';
import { buildCanonicalUrl } from '@/features/seo/services/seoConfig';

export type ProcedureFaqLocale = 'pl' | 'en' | 'de';
export type ProcedureFaqIntent = 'informational' | 'navigational' | 'transactional';

export interface ProcedureFaqItem {
    question: string;
    answer: string;
    keywords: string[];
    intent: ProcedureFaqIntent;
    difficultyScore: number;
    internalLinks: string[];
    urlSlug: string;
}

export interface ProcedureFaqGeneratorInput {
    topic: string;
    locale?: string | null;
    tone: string;
    seedKeywords: string[];
    existingQuestions: string[];
    targetPagePath: string;
    constraints?: string;
}

export interface ProcedureFaqModuleData {
    prompt10008?: string;
    generatorInput: ProcedureFaqGeneratorInput;
    items: ProcedureFaqItem[];
}

export interface ProcedureFaqValidationCheck {
    id:
        | 'faq-count'
        | 'faq-uniqueness'
        | 'faq-answer-length'
        | 'faq-url-slugs'
        | 'faq-internal-links'
        | 'faq-json-ld';
    label: string;
    passed: boolean;
    severity: 'critical' | 'warning';
    details: string;
    suggestedFix?: string;
}

export interface ProcedureFaqValidationReport {
    locale: ProcedureFaqLocale;
    passed: boolean;
    itemCount: number;
    criticalCount: number;
    warningCount: number;
    checks: ProcedureFaqValidationCheck[];
    suggestedFixes: string[];
    jsonLd: JsonLd;
}

export const MIN_PROCEDURE_FAQ_ITEMS = 3;
export const MAX_PROCEDURE_FAQ_ITEMS = 12;
export const MIN_PROCEDURE_FAQ_ANSWER_WORDS = 40;

const LANGUAGE_MAP: Record<ProcedureFaqLocale, string> = {
    pl: 'pl-PL',
    en: 'en-US',
    de: 'de-DE',
};

const DEFAULT_TONE = 'Calm, precise, premium, medically safe';

const FALLBACK_SUBTOPICS: Record<ProcedureFaqLocale, string[]> = {
    pl: ['konsultacja', 'przygotowanie', 'rekonwalescencja', 'bezpieczenstwo'],
    en: ['consultation', 'preparation', 'recovery', 'safety'],
    de: ['beratung', 'vorbereitung', 'erholung', 'sicherheit'],
};

const FALLBACK_LINKS: Record<ProcedureFaqLocale, string[]> = {
    pl: ['/kontakt', '/zespol'],
    en: ['/contact', '/team'],
    de: ['/kontakt', '/team'],
};

const FALLBACK_QUESTIONS: Record<ProcedureFaqLocale, string[]> = {
    pl: [
        'Jak wyglada konsultacja przed zabiegiem?',
        'Jak przygotowac sie do zabiegu?',
        'Jak zwykle przebiega rekonwalescencja?',
    ],
    en: [
        'What happens during the consultation before treatment?',
        'How should I prepare for treatment?',
        'What does recovery usually involve?',
    ],
    de: [
        'Wie laeuft die Beratung vor dem Eingriff ab?',
        'Wie sollte ich mich auf den Eingriff vorbereiten?',
        'Wie verlaeuft die Erholung in der Regel?',
    ],
};

function toText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function uniqueStrings(values: string[]): string[] {
    return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function countWords(text: string): number {
    return text
        .trim()
        .split(/\s+/)
        .map((token) => token.trim())
        .filter(Boolean).length;
}

function normalizeAscii(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeProcedureFaqLocale(locale?: string | null): ProcedureFaqLocale {
    if (locale === 'pl' || locale === 'en' || locale === 'de') {
        return locale;
    }
    return 'en';
}

export function normalizeProcedureFaqSlug(value: string): string {
    return normalizeAscii(value)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
}

function ensureQuestion(question: string, locale: ProcedureFaqLocale): string {
    const trimmed = question.replace(/\s+/g, ' ').trim();
    const fallback = FALLBACK_QUESTIONS[locale][0];
    const resolved = trimmed || fallback;
    return /[?؟]$/.test(resolved) ? resolved : `${resolved}?`;
}

function inferIntent(question: string): ProcedureFaqIntent {
    const normalized = question.toLowerCase();
    if (/(book|consult|price|cost|reserve|booken|termin|umow|konsult)/.test(normalized)) {
        return 'transactional';
    }
    if (/(where|who|which|gdzie|jaki|welche|wo)/.test(normalized)) {
        return 'navigational';
    }
    return 'informational';
}

function buildSafeFallbackAnswer(
    input: ProcedureFaqGeneratorInput,
    locale: ProcedureFaqLocale,
    keyword?: string
): string {
    const topic = toText(input.topic) || 'the procedure';
    const hint = keyword ? ` ${keyword}` : '';
    const constraints = toText(input.constraints);

    if (locale === 'pl') {
        return (
            `Odpowiedz dotyczaca ${topic}${hint} powinna wyjasniac typowy przebieg konsultacji, ` +
            'zakres przygotowania oraz plan dalszych krokow bez skladania obietnic co do wyniku. ' +
            'Lekarz ocenia indywidualne wskazania, omawia ryzyko, rekonwalescencje i realny harmonogram, ' +
            `a ostateczne decyzje sa podejmowane dopiero po badaniu i rozmowie. ${constraints}`
        ).trim();
    }

    if (locale === 'de') {
        return (
            `Die Antwort zu ${topic}${hint} sollte den typischen Ablauf der Beratung, die Vorbereitung ` +
            'und die weiteren Schritte erklaeren, ohne Ergebnisse zu versprechen. Der Arzt bewertet ' +
            'die individuelle Situation, bespricht Risiken, Erholung und den realistischen Zeitplan, ' +
            `wobei die endgueltige Empfehlung erst nach Untersuchung und Gespraech erfolgt. ${constraints}`
        ).trim();
    }

    return (
        `The answer about ${topic}${hint} should explain the usual consultation pathway, preparation, ` +
        'and next steps without promising a result. The clinician reviews individual suitability, ' +
        'discusses risks, recovery, and timing, and any final recommendation is made only after ' +
        `an in-person assessment and discussion. ${constraints}`
    ).trim();
}

function ensureMinimumAnswerLength(
    answer: string,
    input: ProcedureFaqGeneratorInput,
    locale: ProcedureFaqLocale,
    keyword?: string
): string {
    const trimmed = answer.replace(/\s+/g, ' ').trim();
    if (countWords(trimmed) >= MIN_PROCEDURE_FAQ_ANSWER_WORDS) {
        return trimmed;
    }
    const fallback = buildSafeFallbackAnswer(input, locale, keyword);
    return trimmed ? `${trimmed} ${fallback}`.trim() : fallback;
}

export function isValidProcedureFaqInternalLink(link: string): boolean {
    const trimmed = link.trim();
    return (
        Boolean(trimmed) &&
        trimmed.startsWith('/') &&
        !trimmed.startsWith('//') &&
        !/\s/.test(trimmed)
    );
}

function normalizeInternalLinks(
    rawLinks: unknown,
    targetPagePath: string,
    locale: ProcedureFaqLocale
): string[] {
    const links = Array.isArray(rawLinks)
        ? rawLinks.map((value) => toText(value)).filter(isValidProcedureFaqInternalLink)
        : [];

    const defaults = [targetPagePath, ...FALLBACK_LINKS[locale]].filter(
        isValidProcedureFaqInternalLink
    );
    return uniqueStrings(links.length > 0 ? links : defaults).slice(0, 6);
}

function normalizeDifficultyScore(value: unknown, question: string, answer: string): number {
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric >= 1 && numeric <= 100) {
        return Math.round(numeric);
    }

    const score = Math.min(100, 25 + question.length / 3 + countWords(answer));
    return Math.max(1, Math.round(score));
}

function buildFallbackItems(
    items: ProcedureFaqItem[],
    input: ProcedureFaqGeneratorInput,
    locale: ProcedureFaqLocale
): ProcedureFaqItem[] {
    const usedQuestions = new Set(items.map((item) => item.question.toLowerCase()));
    const topics = uniqueStrings([...input.seedKeywords, ...FALLBACK_SUBTOPICS[locale]]);
    const nextItems = [...items];

    for (
        let index = 0;
        nextItems.length < MIN_PROCEDURE_FAQ_ITEMS && index < topics.length + 6;
        index += 1
    ) {
        const keyword =
            topics[index] || FALLBACK_SUBTOPICS[locale][index % FALLBACK_SUBTOPICS[locale].length];
        const baseQuestion = FALLBACK_QUESTIONS[locale][index % FALLBACK_QUESTIONS[locale].length];
        const question = ensureQuestion(
            keyword ? `${baseQuestion.replace(/\?$/, '')} - ${keyword}` : baseQuestion,
            locale
        );
        if (usedQuestions.has(question.toLowerCase())) {
            continue;
        }
        usedQuestions.add(question.toLowerCase());
        nextItems.push({
            question,
            answer: ensureMinimumAnswerLength('', input, locale, keyword),
            keywords: uniqueStrings([keyword, input.topic].filter(Boolean)),
            intent: inferIntent(question),
            difficultyScore: 45,
            internalLinks: normalizeInternalLinks([], input.targetPagePath, locale),
            urlSlug: normalizeProcedureFaqSlug(question),
        });
    }

    return nextItems.slice(0, MAX_PROCEDURE_FAQ_ITEMS);
}

export function normalizeProcedureFaqItems(
    rawItems: unknown,
    input: ProcedureFaqGeneratorInput
): ProcedureFaqItem[] {
    const locale = normalizeProcedureFaqLocale(input.locale);
    const targetPagePath = isValidProcedureFaqInternalLink(input.targetPagePath)
        ? input.targetPagePath
        : '/';
    const source = Array.isArray(rawItems)
        ? rawItems
        : typeof rawItems === 'object' &&
            rawItems !== null &&
            Array.isArray((rawItems as { faqs?: unknown[] }).faqs)
          ? (rawItems as { faqs: unknown[] }).faqs
          : [];

    const normalized: ProcedureFaqItem[] = [];
    const seen = new Set<string>();

    for (const value of source) {
        if (!value || typeof value !== 'object') {
            continue;
        }

        const item = value as Record<string, unknown>;
        const question = ensureQuestion(toText(item.question), locale);
        const dedupeKey = question.toLowerCase();
        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);
        const keywords = uniqueStrings(
            Array.isArray(item.keywords) ? item.keywords.map((entry) => toText(entry)) : []
        ).slice(0, 8);
        const answer = ensureMinimumAnswerLength(toText(item.answer), input, locale, keywords[0]);
        normalized.push({
            question,
            answer,
            keywords,
            intent:
                item.intent === 'informational' ||
                item.intent === 'navigational' ||
                item.intent === 'transactional'
                    ? item.intent
                    : inferIntent(question),
            difficultyScore: normalizeDifficultyScore(item.difficultyScore, question, answer),
            internalLinks: normalizeInternalLinks(item.internalLinks, targetPagePath, locale),
            urlSlug: normalizeProcedureFaqSlug(toText(item.urlSlug) || question),
        });

        if (normalized.length >= MAX_PROCEDURE_FAQ_ITEMS) {
            break;
        }
    }

    return buildFallbackItems(normalized, { ...input, locale, targetPagePath }, locale);
}

export function buildProcedureFaqJsonLd(input: {
    items: ProcedureFaqItem[];
    locale?: string | null;
    targetPagePath: string;
}): JsonLd {
    const locale = normalizeProcedureFaqLocale(input.locale);
    const canonicalUrl = buildCanonicalUrl(input.targetPagePath || '/', locale);

    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        inLanguage: LANGUAGE_MAP[locale],
        mainEntity: input.items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
            keywords: item.keywords.join(', '),
            url: `${canonicalUrl}#${item.urlSlug}`,
        })),
    };
}

export function createDefaultProcedureFaqModule(
    input?: Partial<ProcedureFaqGeneratorInput>
): ProcedureFaqModuleData {
    return {
        prompt10008: '',
        generatorInput: {
            topic: input?.topic ?? '',
            locale: normalizeProcedureFaqLocale(input?.locale),
            tone: input?.tone ?? DEFAULT_TONE,
            seedKeywords: input?.seedKeywords ?? [],
            existingQuestions: input?.existingQuestions ?? [],
            targetPagePath: input?.targetPagePath ?? '/',
            constraints: input?.constraints ?? '',
        },
        items: [],
    };
}

export function validateProcedureFaqModule(
    module: ProcedureFaqModuleData
): ProcedureFaqValidationReport {
    const locale = normalizeProcedureFaqLocale(module.generatorInput.locale);
    const items = Array.isArray(module.items)
        ? module.items.map((item) => ({
              question: toText(item.question),
              answer: toText(item.answer),
              keywords: uniqueStrings(item.keywords ?? []),
              intent: item.intent,
              difficultyScore: item.difficultyScore,
              internalLinks: item.internalLinks ?? [],
              urlSlug: toText(item.urlSlug),
          }))
        : [];
    const normalizedQuestions = items.map((item) => item.question.toLowerCase());
    const uniqueQuestionCount = new Set(normalizedQuestions).size;
    const tooShortAnswers = items.filter(
        (item) => countWords(item.answer) < MIN_PROCEDURE_FAQ_ANSWER_WORDS
    );
    const invalidSlugs = items.filter((item) => !normalizeProcedureFaqSlug(item.urlSlug));
    const invalidLinks = items.filter(
        (item) =>
            item.internalLinks.length === 0 ||
            item.internalLinks.some((link) => !isValidProcedureFaqInternalLink(link))
    );
    const jsonLd = buildProcedureFaqJsonLd({
        items: items as ProcedureFaqItem[],
        locale,
        targetPagePath: module.generatorInput.targetPagePath,
    });
    const mainEntity = Array.isArray(jsonLd.mainEntity) ? jsonLd.mainEntity : [];

    const checks: ProcedureFaqValidationCheck[] = [
        {
            id: 'faq-count',
            label: 'FAQ count',
            passed:
                items.length >= MIN_PROCEDURE_FAQ_ITEMS && items.length <= MAX_PROCEDURE_FAQ_ITEMS,
            severity: 'critical',
            details: `Found ${items.length} FAQs.`,
            suggestedFix: `Keep between ${MIN_PROCEDURE_FAQ_ITEMS} and ${MAX_PROCEDURE_FAQ_ITEMS} items.`,
        },
        {
            id: 'faq-uniqueness',
            label: 'Unique questions',
            passed: uniqueQuestionCount === items.length && items.length >= MIN_PROCEDURE_FAQ_ITEMS,
            severity: 'critical',
            details: `${uniqueQuestionCount} unique questions across ${items.length} items.`,
            suggestedFix:
                'Revise duplicate questions so each FAQ targets a distinct search intent.',
        },
        {
            id: 'faq-answer-length',
            label: 'Answer length',
            passed: tooShortAnswers.length === 0,
            severity: 'critical',
            details:
                tooShortAnswers.length === 0
                    ? 'All answers meet the minimum word threshold.'
                    : `${tooShortAnswers.length} answers are below ${MIN_PROCEDURE_FAQ_ANSWER_WORDS} words.`,
            suggestedFix:
                'Expand short answers with preparation, recovery, safety, or consultation context.',
        },
        {
            id: 'faq-url-slugs',
            label: 'URL slugs',
            passed: invalidSlugs.length === 0,
            severity: 'critical',
            details:
                invalidSlugs.length === 0
                    ? 'Every FAQ has a non-empty slug.'
                    : `${invalidSlugs.length} FAQ slugs are empty.`,
            suggestedFix: 'Generate a lowercase hyphenated slug for each question.',
        },
        {
            id: 'faq-internal-links',
            label: 'Internal links',
            passed: invalidLinks.length === 0,
            severity: 'critical',
            details:
                invalidLinks.length === 0
                    ? 'Every FAQ includes valid internal links.'
                    : `${invalidLinks.length} FAQs contain missing or invalid internal links.`,
            suggestedFix: 'Use relative paths such as /kontakt or the target procedure path.',
        },
        {
            id: 'faq-json-ld',
            label: 'JSON-LD FAQPage',
            passed:
                jsonLd['@type'] === 'FAQPage' &&
                Array.isArray(mainEntity) &&
                mainEntity.length === items.length &&
                mainEntity.every(
                    (entity) =>
                        Boolean((entity as Record<string, unknown>).name) &&
                        typeof (
                            (entity as Record<string, unknown>).acceptedAnswer as { text?: unknown }
                        )?.text === 'string'
                ),
            severity: 'critical',
            details: 'FAQPage schema generated for the current localized dataset.',
            suggestedFix:
                'Rebuild JSON-LD so every question includes a non-empty acceptedAnswer.text field.',
        },
    ];

    const suggestedFixes = checks
        .filter((check) => !check.passed)
        .map((check) => check.suggestedFix || check.label);
    const criticalCount = checks.filter(
        (check) => !check.passed && check.severity === 'critical'
    ).length;
    const warningCount = checks.filter(
        (check) => !check.passed && check.severity === 'warning'
    ).length;

    return {
        locale,
        passed: criticalCount === 0,
        itemCount: items.length,
        criticalCount,
        warningCount,
        checks,
        suggestedFixes,
        jsonLd,
    };
}
