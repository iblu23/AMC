/**
 * Schema Registry Panel
 * 
 * Displays and manages JSON-LD schemas from the schema registry.
 * Wired to /api/admin/seo-command-center-v3/schemas.
 * 
 * @component
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Code2,
    CheckCircle,
    XCircle,
    Copy,
    Eye,
    AlertTriangle,
} from 'lucide-react';

import type {
    JsonLdSchemaEntry,
    SchemaTemplate,
    SupportedLocale,
} from '@/features/seo/types/seoCommandCenter';

function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

interface SchemaRegistryPanelProps {
    locale: SupportedLocale;
    canManage: boolean;
}

export default function SchemaRegistryPanel({ locale, canManage: _canManage }: SchemaRegistryPanelProps) {
    const [templates, setTemplates] = useState<SchemaTemplate[]>([]);
    const [schemas, setSchemas] = useState<JsonLdSchemaEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedSchema, setSelectedSchema] = useState<JsonLdSchemaEntry | null>(null);
    const [showPreview, setShowPreview] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchTemplates = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/seo-command-center-v3/schemas');
            if (res.ok) {
                const json = await res.json();
                if (json.success && json.data?.templates) {
                    setTemplates(json.data.templates);
                }
            }
        } catch {
            setError('Failed to load templates');
        }
    }, []);

    const _fetchSchemas = useCallback(async (pageKey?: string) => {
        if (!pageKey) return;
        try {
            const res = await fetch(`/api/admin/seo-command-center-v3/schemas?pageKey=${pageKey}&locale=${locale}`);
            if (res.ok) {
                const json = await res.json();
                if (json.success && json.data?.schemas) {
                    setSchemas(json.data.schemas);
                }
            }
        } catch {
            setError('Failed to load schemas');
        }
    }, [locale]);

    useEffect(() => {
        setLoading(true);
        void fetchTemplates().finally(() => setLoading(false));
    }, [fetchTemplates]);

    if (loading) {
        return (
            <div className="space-y-4 p-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-[#E2E6EA] rounded-lg animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    {error}
                    <button onClick={() => setError(null)} className="ml-auto text-red-500">&times;</button>
                </div>
            )}

            {/* Templates Section */}
            <div>
                <h3 className="text-lg font-semibold text-[#2D202C] mb-4">Schema Templates</h3>
                <p className="text-sm text-[#5A6A7E] mb-4">
                    Pre-built JSON-LD templates for common medical industry schemas. Select a template to apply it to a page.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {templates.map((template) => (
                        <div
                            key={template.id}
                            className="p-4 rounded-xl border border-[#E2E6EA] bg-white hover:border-[#1D5394]/30 transition-colors"
                        >
                            <div className="flex items-start gap-3">
                                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[#1D5394]/10 flex items-center justify-center">
                                    <Code2 className="w-5 h-5 text-[#1D5394]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm text-[#1D1F26] truncate">{template.name}</h4>
                                    <p className="text-xs text-[#5A6A7E] mt-0.5">{template.description}</p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E]">
                                            {template.type}
                                        </span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E]">
                                            {template.category}
                                        </span>
                                    </div>
                                    {template.medicalGuidelines && template.medicalGuidelines.length > 0 && (
                                        <div className="mt-2 text-[10px] text-amber-600">
                                            {template.medicalGuidelines.length} medical guideline{template.medicalGuidelines.length > 1 ? 's' : ''}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Active Schemas */}
            {schemas.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold text-[#2D202C] mb-4">Active Schemas</h3>
                    <div className="space-y-3">
                        {schemas.map((schema) => (
                            <div
                                key={schema.id}
                                className={cn(
                                    'p-4 rounded-xl border bg-white flex items-center gap-4 cursor-pointer transition-all',
                                    selectedSchema?.id === schema.id
                                        ? 'border-[#1D5394] ring-1 ring-[#1D5394]/20'
                                        : 'border-[#E2E6EA] hover:border-[#1D5394]/30'
                                )}
                                onClick={() => setSelectedSchema(schema)}
                            >
                                <div className="flex-shrink-0">
                                    {schema.isActive
                                        ? <CheckCircle className="w-5 h-5 text-emerald-500" />
                                        : <XCircle className="w-5 h-5 text-[#5A6A7E]" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-[#1D1F26]">{schema.name}</div>
                                    <div className="text-xs text-[#5A6A7E]">
                                        {schema.schemaType} • {schema.locale} • Priority {schema.priority}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {schema.validated && (
                                        <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-700 rounded">
                                            Validated
                                        </span>
                                    )}
                                    {schema.aiGenerated && (
                                        <span className="px-2 py-0.5 text-[10px] font-medium bg-violet-50 text-violet-700 rounded">
                                            AI
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Schema Preview */}
            {selectedSchema && (
                <div className="rounded-xl border border-[#E2E6EA] bg-white p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-[#2D202C]">{selectedSchema.name}</h4>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    void navigator.clipboard.writeText(selectedSchema.rawJson || JSON.stringify(selectedSchema.jsonLd, null, 2));
                                }}
                                className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-[#E2E6EA] hover:bg-[#F4F6F8] transition-colors"
                            >
                                <Copy className="w-3 h-3" />
                                Copy
                            </button>
                            <button
                                onClick={() => setShowPreview(!showPreview)}
                                className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-[#E2E6EA] hover:bg-[#F4F6F8] transition-colors"
                            >
                                <Eye className="w-3 h-3" />
                                {showPreview ? 'Hide' : 'Preview'}
                            </button>
                        </div>
                    </div>
                    {showPreview && (
                        <pre className="p-4 rounded-lg bg-[#1D1F26] text-green-400 text-xs overflow-auto max-h-96 font-mono">
                            {selectedSchema.rawJson || JSON.stringify(selectedSchema.jsonLd, null, 2)}
                        </pre>
                    )}
                    {selectedSchema.validationErrors && selectedSchema.validationErrors.length > 0 && (
                        <div className="mt-3 p-3 bg-amber-50 rounded-lg text-xs text-amber-700">
                            <strong>Validation Issues:</strong>
                            <ul className="mt-1 list-disc list-inside">
                                {selectedSchema.validationErrors.map((e, i) => (
                                    <li key={i}>{e}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
