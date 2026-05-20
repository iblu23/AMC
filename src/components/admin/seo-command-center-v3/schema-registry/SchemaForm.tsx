'use client';

import { useState, useEffect } from 'react';
import { Loader2, Sparkles, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import type {
    JsonLdSchemaEntry,
    SchemaTemplate,
    SchemaType,
    SupportedLocale,
    SeoValidationResult,
} from '@/features/seo/types/seoCommandCenter';

function cn(...c: (string | boolean | undefined | null)[]) {
    return c.filter(Boolean).join(' ');
}

const SCHEMA_TYPES: SchemaType[] = [
    'MedicalClinic', 'Physician', 'MedicalProcedure', 'LocalBusiness',
    'MedicalBusiness', 'Organization', 'WebSite', 'WebPage', 'MedicalWebPage',
    'FAQPage', 'BreadcrumbList', 'Article', 'NewsArticle',
    'Service', 'Offer', 'CollectionPage', 'ImageGallery',
    'HowTo', 'ContactPage', 'AboutPage', 'AggregateRating', 'Review',
    'SoftwareApplication', 'WebPageElement',
];

export interface SchemaFormValues {
    pageKey: string;
    locale: SupportedLocale;
    schemaType: SchemaType;
    name: string;
    rawJson: string;
    isActive: boolean;
    priority: number;
}

interface SchemaFormProps {
    initial?: Partial<SchemaFormValues>;
    pageKey?: string;
    locale: SupportedLocale;
    templates: SchemaTemplate[];
    onSubmit: (values: SchemaFormValues) => Promise<void>;
    onCancel: () => void;
    submitLabel?: string;
    schema?: JsonLdSchemaEntry | null;
    pageSchemaTypes?: SchemaType[] | null;
}

export default function SchemaForm({
    initial,
    pageKey,
    locale,
    templates,
    onSubmit,
    onCancel,
    submitLabel = 'Save',
    schema,
    pageSchemaTypes,
}: SchemaFormProps) {
    const visibleSchemaTypes = pageSchemaTypes && pageSchemaTypes.length > 0
        ? pageSchemaTypes
        : SCHEMA_TYPES;
    const [values, setValues] = useState<SchemaFormValues>({
        pageKey: initial?.pageKey ?? pageKey ?? '',
        locale: initial?.locale ?? locale,
        schemaType: initial?.schemaType ?? 'MedicalClinic',
        name: initial?.name ?? '',
        rawJson: initial?.rawJson ?? '{\n  "@context": "https://schema.org",\n  "@type": "MedicalClinic"\n}',
        isActive: initial?.isActive ?? true,
        priority: initial?.priority ?? 0,
    });
    const [validation, setValidation] = useState<SeoValidationResult | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [aiGenerating, setAiGenerating] = useState(false);
    const [aiContext, setAiContext] = useState('');
    const [showAiPanel, setShowAiPanel] = useState(false);

    useEffect(() => {
        if (schema) {
            setValues({
                pageKey: schema.pageKey,
                locale: schema.locale,
                schemaType: schema.schemaType,
                name: schema.name,
                rawJson: schema.rawJson || JSON.stringify(schema.jsonLd, null, 2),
                isActive: schema.isActive,
                priority: schema.priority,
            });
        }
    }, [schema]);

    const applyTemplate = (t: SchemaTemplate) => {
        setValues((v) => ({
            ...v,
            schemaType: t.type,
            name: v.name || t.name,
            rawJson: JSON.stringify(t.templateJson, null, 2),
        }));
    };

    const validate = async () => {
        try {
            const res = await fetch('/api/admin/seo-command-center-v3/schemas', {
                method: 'GET',
            });
            void res;
            const result = validateJsonLocally(values.rawJson);
            setValidation(result);
        } catch {
            setValidation(null);
        }
    };

    const validateJsonLocally = (raw: string): SeoValidationResult => {
        const errors: SeoValidationResult['errors'] = [];
        const warnings: SeoValidationResult['warnings'] = [];
        let obj: Record<string, unknown> | null = null;

        try {
            obj = JSON.parse(raw) as Record<string, unknown>;
        } catch (e) {
            errors.push({ field: 'json', code: 'invalid_json', message: e instanceof Error ? e.message : 'Invalid JSON', severity: 'critical' });
            return { valid: false, score: 0, errors, warnings, suggestions: [] };
        }

        if (!obj['@context']) errors.push({ field: '@context', code: 'missing_context', message: 'Missing @context', severity: 'error' });
        if (!obj['@type']) errors.push({ field: '@type', code: 'missing_type', message: 'Missing @type', severity: 'error' });
        if (!obj['name']) warnings.push({ field: 'name', code: 'missing_name', message: 'Missing name field', severity: 'warning' });

        const score = Math.max(0, 100 - errors.length * 20 - warnings.length * 5);
        return { valid: errors.filter(e => e.severity === 'critical').length === 0, score, errors, warnings, suggestions: [] };
    };

    const handleAiGenerate = async () => {
        setAiGenerating(true);
        try {
            const res = await fetch('/api/admin/seo-command-center-v3/schemas/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    schemaType: values.schemaType,
                    context: aiContext,
                    locale: values.locale,
                    pageKey: values.pageKey,
                }),
            });
            if (res.ok) {
                const json = await res.json() as { success: boolean; data?: { rawJson: string; validation: SeoValidationResult } };
                if (json.success && json.data) {
                    setValues((v) => ({ ...v, rawJson: json.data!.rawJson }));
                    setValidation(json.data.validation);
                    setShowAiPanel(false);
                }
            }
        } finally {
            setAiGenerating(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await onSubmit(values);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {/* Page key + locale + type + name */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Page Key</label>
                    <input
                        value={values.pageKey}
                        onChange={(e) => setValues((v) => ({ ...v, pageKey: e.target.value }))}
                        placeholder="e.g. home, zabiegi, kontakt"
                        required
                        className="w-full px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Locale</label>
                    <select
                        value={values.locale}
                        onChange={(e) => setValues((v) => ({ ...v, locale: e.target.value as SupportedLocale }))}
                        className="w-full px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 bg-white"
                    >
                        {(['pl', 'en', 'de'] as SupportedLocale[]).map((l) => (
                            <option key={l} value={l}>{l.toUpperCase()}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Schema Type</label>
                    <select
                        value={values.schemaType}
                        onChange={(e) => setValues((v) => ({ ...v, schemaType: e.target.value as SchemaType }))}
                        className="w-full px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 bg-white"
                    >
                        {visibleSchemaTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Name</label>
                    <input
                        value={values.name}
                        onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
                        placeholder="Descriptive schema name"
                        required
                        className="w-full px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30"
                    />
                </div>
            </div>

            {/* Template picker */}
            {templates.length > 0 && (
                <div>
                    <label className="block text-xs font-medium text-[#5A6A7E] mb-2">Apply Template</label>
                    <div className="flex flex-wrap gap-2">
                        {templates.filter((t) => t.type === values.schemaType || t.category === 'medical').slice(0, 6).map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => applyTemplate(t)}
                                className="px-2 py-1 text-xs rounded border border-[#1D5394]/30 text-[#1D5394] hover:bg-[#1D5394]/10 transition-colors"
                            >
                                {t.name}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* JSON editor */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#5A6A7E]">JSON-LD</label>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void validate()}
                            className="text-xs text-[#1D5394] hover:underline"
                        >
                            Validate
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowAiPanel(!showAiPanel)}
                            className="flex items-center gap-1 text-xs text-violet-600 hover:underline"
                        >
                            <Sparkles className="w-3 h-3" />
                            AI Generate
                        </button>
                    </div>
                </div>
                {showAiPanel && (
                    <div className="mb-2 p-3 rounded-lg bg-violet-50 border border-violet-200 space-y-2">
                        <textarea
                            value={aiContext}
                            onChange={(e) => setAiContext(e.target.value)}
                            placeholder="Describe the page context, services, or any specific details to include…"
                            rows={2}
                            className="w-full px-2 py-1.5 text-xs border border-violet-200 rounded bg-white resize-none focus:outline-none focus:ring-1 focus:ring-violet-400"
                        />
                        <button
                            type="button"
                            onClick={() => void handleAiGenerate()}
                            disabled={aiGenerating}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-violet-600 text-white rounded hover:bg-violet-700 disabled:opacity-60 transition-colors"
                        >
                            {aiGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                            {aiGenerating ? 'Generating…' : 'Generate'}
                        </button>
                    </div>
                )}
                <textarea
                    value={values.rawJson}
                    onChange={(e) => setValues((v) => ({ ...v, rawJson: e.target.value }))}
                    rows={14}
                    spellCheck={false}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#E2E6EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 bg-[#1D1F26] text-green-400 resize-y"
                />
            </div>

            {/* Validation feedback */}
            {validation && (
                <div className={cn(
                    'p-3 rounded-lg text-xs space-y-1',
                    validation.valid ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'
                )}>
                    <div className="flex items-center gap-1.5 font-medium">
                        {validation.valid
                            ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            : <XCircle className="w-3.5 h-3.5 text-red-500" />}
                        <span>Score: {validation.score}/100</span>
                    </div>
                    {validation.errors.map((e, i) => (
                        <div key={i} className="flex items-start gap-1 text-red-600">
                            <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            <span>{e.message}</span>
                        </div>
                    ))}
                    {validation.warnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-1 text-amber-600">
                            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            <span>{w.message}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Priority + active */}
            <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={values.isActive}
                        onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
                        className="w-4 h-4 rounded text-[#1D5394]"
                    />
                    <span className="text-xs text-[#5A6A7E]">Active</span>
                </label>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-[#5A6A7E]">Priority</label>
                    <input
                        type="number"
                        value={values.priority}
                        onChange={(e) => setValues((v) => ({ ...v, priority: Number(e.target.value) }))}
                        className="w-16 px-2 py-1 text-xs border border-[#E2E6EA] rounded"
                        min={0} max={100}
                    />
                </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E6EA]">
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 text-sm border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#1D5394]/90 disabled:opacity-60 transition-colors"
                >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submitLabel}
                </button>
            </div>
        </form>
    );
}
