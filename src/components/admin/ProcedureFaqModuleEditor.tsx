'use client';

import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import ProcedureFaqAccordion from '@/components/faq/ProcedureFaqAccordion';
import {
    createDefaultProcedureFaqModule,
    normalizeProcedureFaqLocale,
    validateProcedureFaqModule,
    type ProcedureFaqModuleData,
} from '@/features/procedures/faqModule';
import {
    buildProcedureFaqHtmlSnippet,
    buildProcedureFaqReactExample,
    buildProcedureFaqVanillaJsExample,
} from '@/features/procedures/faqSnippets';
import type { ProcedureFaqItem } from '@/features/procedures/faqModule';
import type { ProcedureStructuredSection } from './ProcedureStructuredSectionsEditor';

interface ProcedureFaqModuleEditorProps {
    section: ProcedureStructuredSection;
    locale: 'pl' | 'en' | 'de';
    pageTopic: string;
    targetPagePath: string;
    onChange: (updates: Partial<ProcedureStructuredSection>) => void;
    onGenerateFaqs?: () => void | Promise<void>;
    generating?: boolean;
}

const QA_STEPS = [
    'Set topic, locale, tone, seed keywords, existing questions, target page path, and any optional constraints.',
    'Run Generate FAQs and confirm the module returns between 3 and 12 unique items.',
    'Review the validation report and resolve any critical failures before publishing.',
    'Test keyboard navigation with Tab, Arrow Up, Arrow Down, Home, End, Enter, and Space on the accordion preview.',
    'Inspect the JSON-LD output and confirm the FAQPage mainEntity count matches the visible accordion items.',
    'Check the HTML, vanilla JS, and React snippets in a local browser and confirm first render stays lightweight.',
];

const SAMPLE_OUTPUT = [
    {
        question: 'How should I prepare for consultation before treatment?',
        answer: 'Preparation starts with a focused consultation, medical history review, and discussion of goals, timing, and recovery expectations. Your clinician explains what information, tests, or previous records may be useful, outlines any important precautions, and confirms whether the proposed plan is appropriate for your individual situation before any decision is made.',
        keywords: ['consultation', 'preparation', 'treatment planning'],
        intent: 'informational',
        difficultyScore: 42,
        internalLinks: ['/contact', '/team'],
        urlSlug: 'prepare-for-consultation-before-treatment',
    },
];

function parseList(value: string): string[] {
    return value
        .split(/\n|,/)
        .map((entry) => entry.trim())
        .filter(Boolean);
}

function listValue(values: string[]): string {
    return values.join('\n');
}

export default function ProcedureFaqModuleEditor({
    section,
    locale,
    pageTopic,
    targetPagePath,
    onChange,
    onGenerateFaqs,
    generating = false,
}: ProcedureFaqModuleEditorProps) {
    const moduleData: ProcedureFaqModuleData = useMemo(() => {
        const fallback = createDefaultProcedureFaqModule({
            topic: pageTopic || section.title,
            locale,
            targetPagePath,
        });

        return {
            ...fallback,
            ...section.faqModule,
            generatorInput: {
                ...fallback.generatorInput,
                ...section.faqModule?.generatorInput,
                topic: section.faqModule?.generatorInput?.topic || pageTopic || section.title,
                locale: normalizeProcedureFaqLocale(
                    section.faqModule?.generatorInput?.locale || locale
                ),
                tone:
                    section.faqModule?.generatorInput?.tone ||
                    'Calm, precise, premium, medically safe',
                targetPagePath:
                    section.faqModule?.generatorInput?.targetPagePath || targetPagePath || '/',
            },
            items: section.faqModule?.items ?? [],
        };
    }, [locale, pageTopic, section.faqModule, section.title, targetPagePath]);

    const validation = useMemo(() => validateProcedureFaqModule(moduleData), [moduleData]);
    const snippetInput = useMemo(
        () => ({
            items: moduleData.items,
            locale: moduleData.generatorInput.locale,
            targetPagePath: moduleData.generatorInput.targetPagePath,
        }),
        [
            moduleData.generatorInput.locale,
            moduleData.generatorInput.targetPagePath,
            moduleData.items,
        ]
    );

    const updateFaqModule = (next: ProcedureFaqModuleData) => {
        onChange({ faqModule: next });
    };

    return (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h5 className="text-sm font-semibold text-[#1A2332]">Phase 5 FAQ Module</h5>
                    <p className="mt-1 text-xs text-[#5A6A7E]">
                        Uses base prompt 10008 plus explicit inputs for scalable SEO FAQ generation.
                    </p>
                </div>
                {onGenerateFaqs && (
                    <button
                        type="button"
                        onClick={() => onGenerateFaqs()}
                        disabled={generating}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-3 py-2 text-xs font-semibold text-white transition-colors duration-200 ease-in-out hover:bg-[#174275] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Sparkles className={`h-4 w-4 ${generating ? 'animate-pulse' : ''}`} />
                        {generating ? 'Generating FAQs...' : 'Generate FAQs'}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <input
                    aria-label="FAQ topic"
                    value={moduleData.generatorInput.topic}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                topic: event.target.value,
                            },
                        })
                    }
                    className="rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                    placeholder="Topic"
                />
                <input
                    aria-label="FAQ tone"
                    value={moduleData.generatorInput.tone}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                tone: event.target.value,
                            },
                        })
                    }
                    className="rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                    placeholder="Tone"
                />
                <input
                    aria-label="Target page path"
                    value={moduleData.generatorInput.targetPagePath}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                targetPagePath: event.target.value,
                            },
                        })
                    }
                    className="rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                    placeholder="Target page path"
                />
                <select
                    aria-label="FAQ locale"
                    value={normalizeProcedureFaqLocale(moduleData.generatorInput.locale)}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                locale: event.target.value,
                            },
                        })
                    }
                    className="rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                >
                    <option value="pl">pl</option>
                    <option value="en">en</option>
                    <option value="de">de</option>
                </select>
            </div>

            <textarea
                aria-label="Prompt 10008 override"
                value={moduleData.prompt10008 || ''}
                onChange={(event) =>
                    updateFaqModule({
                        ...moduleData,
                        prompt10008: event.target.value,
                    })
                }
                rows={3}
                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                placeholder="Prompt 10008 override"
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <textarea
                    aria-label="Seed keywords"
                    value={listValue(moduleData.generatorInput.seedKeywords)}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                seedKeywords: parseList(event.target.value),
                            },
                        })
                    }
                    rows={4}
                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                    placeholder="Seed keywords, one per line"
                />
                <textarea
                    aria-label="Existing questions"
                    value={listValue(moduleData.generatorInput.existingQuestions)}
                    onChange={(event) =>
                        updateFaqModule({
                            ...moduleData,
                            generatorInput: {
                                ...moduleData.generatorInput,
                                existingQuestions: parseList(event.target.value),
                            },
                        })
                    }
                    rows={4}
                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                    placeholder="Existing questions to avoid, one per line"
                />
            </div>

            <textarea
                aria-label="Optional constraints"
                value={moduleData.generatorInput.constraints || ''}
                onChange={(event) =>
                    updateFaqModule({
                        ...moduleData,
                        generatorInput: {
                            ...moduleData.generatorInput,
                            constraints: event.target.value,
                        },
                    })
                }
                rows={3}
                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                placeholder="Optional constraints"
            />

            <div className="rounded-xl border border-[#DDE2E8] bg-white p-4">
                <div className="mb-3 flex items-center gap-2">
                    {validation.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                    <p className="text-sm font-semibold text-[#1A2332]">
                        Validation {validation.passed ? 'passed' : 'requires attention'}
                    </p>
                </div>
                <ul className="space-y-2 text-sm text-[#435062]">
                    {validation.checks.map((check) => (
                        <li key={check.id} className="flex items-start gap-2">
                            <span
                                className={`mt-0.5 h-2.5 w-2.5 rounded-full ${check.passed ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            />
                            <span>
                                <strong>{check.label}:</strong> {check.details}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Inline FAQ item editor */}
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h6 className="text-sm font-semibold text-[#1A2332]">
                        FAQ Items
                        {moduleData.items.length > 0 && (
                            <span className="ml-2 rounded-full bg-[#EEF3FB] px-2 py-0.5 text-xs font-medium text-[#1D5394]">
                                {moduleData.items.length}
                            </span>
                        )}
                    </h6>
                    {moduleData.items.length === 0 && (
                        <p className="text-xs text-[#8A9AAB]">
                            Generate FAQs above or add items manually.
                        </p>
                    )}
                </div>

                {moduleData.items.map((item, index) => (
                    <div
                        key={index}
                        className="rounded-xl border border-[#D4DCE5] bg-white p-4 space-y-3"
                    >
                        <div className="flex items-center gap-2">
                            <span className="shrink-0 rounded-full bg-[#EEF3FB] px-2 py-0.5 text-xs font-semibold text-[#1D5394]">
                                {index + 1}
                            </span>
                            <input
                                aria-label={`FAQ ${index + 1} question`}
                                value={item.question}
                                onChange={(e) => {
                                    const updated = [...moduleData.items];
                                    updated[index] = { ...item, question: e.target.value };
                                    updateFaqModule({ ...moduleData, items: updated });
                                }}
                                className="flex-1 rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm font-medium text-[#1A2332]"
                                placeholder="Question..."
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const updated = moduleData.items.filter((_, i) => i !== index);
                                    updateFaqModule({ ...moduleData, items: updated });
                                }}
                                className="shrink-0 rounded-lg p-2 text-[#8A9AAB] transition-colors hover:bg-red-50 hover:text-red-600"
                                aria-label={`Delete FAQ item ${index + 1}`}
                            >
                                <Trash2 size={15} />
                            </button>
                        </div>
                        <textarea
                            aria-label={`FAQ ${index + 1} answer`}
                            value={item.answer}
                            onChange={(e) => {
                                const updated = [...moduleData.items];
                                updated[index] = { ...item, answer: e.target.value };
                                updateFaqModule({ ...moduleData, items: updated });
                            }}
                            rows={4}
                            className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm text-[#1A2332]"
                            placeholder="Answer..."
                        />
                    </div>
                ))}

                <button
                    type="button"
                    onClick={() => {
                        const newItem: ProcedureFaqItem = {
                            question: '',
                            answer: '',
                            keywords: [],
                            intent: 'informational',
                            difficultyScore: 50,
                            internalLinks: [
                                moduleData.generatorInput.targetPagePath || '/',
                            ],
                            urlSlug: '',
                        };
                        updateFaqModule({
                            ...moduleData,
                            items: [...moduleData.items, newItem],
                        });
                    }}
                    disabled={moduleData.items.length >= 12}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#B8C4D0] px-4 py-2.5 text-sm text-[#5A6A7E] transition-colors hover:border-[#1D5394] hover:text-[#1D5394] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Plus size={15} />
                    Add FAQ item
                </button>
            </div>

            {moduleData.items.length > 0 && (
                <>
                    <ProcedureFaqAccordion
                        items={moduleData.items}
                        locale={moduleData.generatorInput.locale}
                        targetPagePath={moduleData.generatorInput.targetPagePath}
                    />

                    <details className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-[#1A2332]">
                            Raw JSON
                        </summary>
                        <textarea
                            aria-label="Generated FAQ JSON"
                            readOnly
                            value={JSON.stringify(moduleData.items, null, 2)}
                            rows={12}
                            className="mt-3 w-full rounded-lg border border-[#D4DCE5] bg-[#0F172A] px-3 py-3 font-mono text-xs text-[#E2E8F0]"
                        />
                    </details>
                </>
            )}

            <details className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#1A2332]">
                    HTML snippet
                </summary>
                <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                    {buildProcedureFaqHtmlSnippet(snippetInput)}
                </pre>
            </details>

            <details className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#1A2332]">
                    Vanilla JS example
                </summary>
                <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                    {buildProcedureFaqVanillaJsExample(snippetInput)}
                </pre>
            </details>

            <details className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#1A2332]">
                    React example
                </summary>
                <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-[#1A2332]">
                    {buildProcedureFaqReactExample(snippetInput)}
                </pre>
            </details>

            <details className="rounded-lg border border-[#DDE2E8] bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#1A2332]">
                    Sample input, expected output, and QA plan
                </summary>
                <div className="mt-3 space-y-4 text-sm text-[#435062]">
                    <div>
                        <h6 className="font-semibold text-[#1A2332]">Sample input</h6>
                        <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-lg bg-[#F8FAFD] p-3 text-xs text-[#1A2332]">
                            {JSON.stringify(
                                {
                                    topic: pageTopic || section.title,
                                    locale,
                                    tone: 'Calm, precise, premium, medically safe',
                                    seedKeywords: ['consultation', 'recovery', 'preparation'],
                                    existingQuestions: ['How long does recovery take?'],
                                    targetPagePath,
                                    constraints:
                                        'Avoid guarantees and encourage consultation for individual advice.',
                                },
                                null,
                                2
                            )}
                        </pre>
                    </div>
                    <div>
                        <h6 className="font-semibold text-[#1A2332]">Expected output shape</h6>
                        <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-lg bg-[#F8FAFD] p-3 text-xs text-[#1A2332]">
                            {JSON.stringify(SAMPLE_OUTPUT, null, 2)}
                        </pre>
                    </div>
                    <div>
                        <h6 className="font-semibold text-[#1A2332]">Step-by-step QA plan</h6>
                        <ol className="mt-2 list-decimal space-y-1 pl-5">
                            {QA_STEPS.map((step) => (
                                <li key={step}>{step}</li>
                            ))}
                        </ol>
                    </div>
                </div>
            </details>
        </div>
    );
}
