/**
 * Schema Registry Panel
 *
 * End-to-end JSON-LD schema management: browse templates, create/edit/delete
 * schemas per page+locale, AI-generate, validate, toggle active, duplicate.
 *
 * @component
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Code2, AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';

import type {
    JsonLdSchemaEntry,
    SchemaTemplate,
    SchemaType,
    SupportedLocale,
} from '@/features/seo/types/seoCommandCenter';
import type { SchemaFormValues } from './schema-registry/SchemaForm';

import SchemaForm from './schema-registry/SchemaForm';
import SchemaList from './schema-registry/SchemaList';
import SchemaPreviewDrawer from './schema-registry/SchemaPreviewDrawer';

interface SchemaRegistryPanelProps {
    locale: SupportedLocale;
    canManage: boolean;
    pageKey?: string;
}

type PanelView = 'list' | 'create' | 'edit';

export default function SchemaRegistryPanel({ locale, canManage, pageKey }: SchemaRegistryPanelProps) {
    const [templates, setTemplates] = useState<SchemaTemplate[]>([]);
    const [schemas, setSchemas] = useState<JsonLdSchemaEntry[]>([]);
    const [pageSchemaTypes, setPageSchemaTypes] = useState<SchemaType[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<PanelView>('list');
    const [editingSchema, setEditingSchema] = useState<JsonLdSchemaEntry | null>(null);
    const [previewSchema, setPreviewSchema] = useState<JsonLdSchemaEntry | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [aiGenerating, setAiGenerating] = useState(false);

    const notify = (msg: string) => {
        setSuccess(msg);
        setTimeout(() => setSuccess(null), 3000);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [tRes, sRes] = await Promise.all([
                fetch(pageKey
                    ? `/api/admin/seo-command-center-v3/schemas?templates=true&pageKey=${encodeURIComponent(pageKey)}`
                    : '/api/admin/seo-command-center-v3/schemas'),
                pageKey
                    ? fetch(`/api/admin/seo-command-center-v3/schemas?pageKey=${encodeURIComponent(pageKey)}&locale=${locale}`)
                    : Promise.resolve(null),
            ]);

            if (tRes.ok) {
                const j = await tRes.json() as { success: boolean; data?: { templates: SchemaTemplate[]; pageSchemaTypes?: SchemaType[] | null } };
                if (j.success && j.data?.templates) setTemplates(j.data.templates);
                if (j.success && j.data?.pageSchemaTypes) setPageSchemaTypes(j.data.pageSchemaTypes);
            }
            if (sRes?.ok) {
                const j = await sRes.json() as { success: boolean; data?: { schemas: JsonLdSchemaEntry[] } };
                if (j.success && j.data?.schemas) setSchemas(j.data.schemas);
            }
        } catch {
            setError('Failed to load schema data');
        } finally {
            setLoading(false);
        }
    }, [pageKey, locale]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    // ── CREATE ────────────────────────────────────────────────────────────────

    const handleCreate = async (values: SchemaFormValues) => {
        let parsed: Record<string, unknown> = {};
        try { parsed = JSON.parse(values.rawJson) as Record<string, unknown>; } catch { /* use empty */ }

        const res = await fetch('/api/admin/seo-command-center-v3/schemas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                pageKey: values.pageKey,
                locale: values.locale,
                schemaType: values.schemaType,
                name: values.name,
                jsonLd: parsed,
                rawJson: values.rawJson,
                isActive: values.isActive,
                priority: values.priority,
            }),
        });
        const j = await res.json() as { success: boolean; error?: string };
        if (j.success) {
            notify('Schema created');
            setView('list');
            await fetchData();
        } else {
            setError(j.error ?? 'Failed to create schema');
        }
    };

    // ── UPDATE ────────────────────────────────────────────────────────────────

    const handleUpdate = async (values: SchemaFormValues) => {
        if (!editingSchema) return;
        let parsed: Record<string, unknown> = {};
        try { parsed = JSON.parse(values.rawJson) as Record<string, unknown>; } catch { /* use empty */ }

        const res = await fetch(`/api/admin/seo-command-center-v3/schemas/${editingSchema.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                pageKey: values.pageKey,
                locale: values.locale,
                schemaType: values.schemaType,
                name: values.name,
                jsonLd: parsed,
                rawJson: values.rawJson,
                isActive: values.isActive,
                priority: values.priority,
            }),
        });
        const j = await res.json() as { success: boolean; error?: string };
        if (j.success) {
            notify('Schema updated');
            setView('list');
            setEditingSchema(null);
            await fetchData();
        } else {
            setError(j.error ?? 'Failed to update schema');
        }
    };

    // ── DELETE ────────────────────────────────────────────────────────────────

    const handleDelete = async (schema: JsonLdSchemaEntry) => {
        if (!confirm(`Delete "${schema.name}"? This cannot be undone.`)) return;
        const res = await fetch(`/api/admin/seo-command-center-v3/schemas/${schema.id}`, { method: 'DELETE' });
        const j = await res.json() as { success: boolean; error?: string };
        if (j.success) {
            notify('Schema deleted');
            if (selectedId === schema.id) setSelectedId(null);
            if (previewSchema?.id === schema.id) setPreviewSchema(null);
            await fetchData();
        } else {
            setError(j.error ?? 'Failed to delete schema');
        }
    };

    // ── TOGGLE ACTIVE ─────────────────────────────────────────────────────────

    const handleToggleActive = async (schema: JsonLdSchemaEntry) => {
        const res = await fetch(`/api/admin/seo-command-center-v3/schemas/${schema.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle' }),
        });
        const j = await res.json() as { success: boolean; data?: JsonLdSchemaEntry; error?: string };
        if (j.success) {
            notify(`Schema ${j.data?.isActive ? 'activated' : 'deactivated'}`);
            await fetchData();
        } else {
            setError(j.error ?? 'Failed to toggle schema');
        }
    };

    // ── DUPLICATE ─────────────────────────────────────────────────────────────

    const handleDuplicate = async (schema: JsonLdSchemaEntry) => {
        const res = await fetch(`/api/admin/seo-command-center-v3/schemas/${schema.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'duplicate' }),
        });
        const j = await res.json() as { success: boolean; error?: string };
        if (j.success) {
            notify('Schema duplicated');
            await fetchData();
        } else {
            setError(j.error ?? 'Failed to duplicate schema');
        }
    };

    // ── VALIDATE ──────────────────────────────────────────────────────────────

    const handleAiGenerate = async () => {
        if (!canManage || !pageKey) return;
        setAiGenerating(true);
        try {
            const res = await fetch('/api/ai/local-seo-assist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'generate',
                    lang: locale,
                    context: {
                        entityType: 'patient_content',
                        entityName: pageKey,
                        entitySlug: pageKey,
                        locationName: 'Art Medical Center',
                        country: 'PL',
                    },
                    data: {
                        titleVariant: '',
                        descriptionVariant: '',
                        contentVariant: '',
                        schemaMarkup: {},
                    },
                }),
            });
            if (res.ok) {
                const json = await res.json();
                if (json.success && json.data?.generated?.schemaMarkup) {
                    // Create new schema from AI-generated markup
                    const schemaRes = await fetch('/api/admin/seo-command-center-v3/schemas', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            pageKey,
                            locale,
                            schemaType: 'MedicalClinic',
                            name: `AI Generated Schema - ${new Date().toLocaleDateString()}`,
                            jsonLd: json.data.generated.schemaMarkup,
                            rawJson: JSON.stringify(json.data.generated.schemaMarkup, null, 2),
                            isActive: true,
                            priority: 0,
                            aiGenerated: true,
                        }),
                    });
                    if (schemaRes.ok) {
                        notify('AI schema generated and created');
                        await fetchData();
                    }
                }
            }
        } catch (err) {
            setError('AI generation failed');
        } finally {
            setAiGenerating(false);
        }
    };

    const handleValidate = async (schema: JsonLdSchemaEntry) => {
        const res = await fetch(`/api/admin/seo-command-center-v3/schemas/${schema.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'validate' }),
        });
        const j = await res.json() as { success: boolean; data?: { validation: { score: number } }; error?: string };
        if (j.success) {
            notify(`Validated — score ${j.data?.validation?.score ?? 0}/100`);
            await fetchData();
        } else {
            setError(j.error ?? 'Validation failed');
        }
    };

    // ── RENDER ────────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="space-y-3 p-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-[#E2E6EA] rounded-xl animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-5 relative">
            {/* Notifications */}
            {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span className="flex-1">{error}</span>
                    <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">&times;</button>
                </div>
            )}
            {success && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
                    {success}
                </div>
            )}

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-[#1D1F26]">Schema Registry</h3>
                    <p className="text-xs text-[#5A6A7E] mt-0.5">
                        {pageKey
                            ? `${schemas.length} schema${schemas.length !== 1 ? 's' : ''} for "${pageKey}" · ${locale.toUpperCase()}`
                            : `${templates.length} templates available`}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => void fetchData()}
                        className="p-2 rounded-lg border border-[#E2E6EA] hover:bg-[#F4F6F8] transition-colors"
                        aria-label="Refresh"
                        title="Refresh"
                    >
                        <RefreshCw className="w-4 h-4 text-[#5A6A7E]" />
                    </button>
                    {canManage && view === 'list' && pageKey && (
                        <button
                            onClick={() => void handleAiGenerate()}
                            disabled={aiGenerating}
                            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 transition-colors disabled:opacity-50"
                            title="Generate schema with AI"
                        >
                            {aiGenerating ? (
                                <>
                                    <div className="w-4 h-4 animate-spin rounded-full border-2 border-violet-700 border-t-transparent" />
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    AI Generate
                                </>
                            )}
                        </button>
                    )}
                    {canManage && view === 'list' && (
                        <button
                            onClick={() => { setView('create'); setEditingSchema(null); }}
                            className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#1D5394]/90 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            New Schema
                        </button>
                    )}
                    {view !== 'list' && (
                        <button
                            onClick={() => { setView('list'); setEditingSchema(null); }}
                            className="px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </div>

            {/* Create / Edit form */}
            {(view === 'create' || view === 'edit') && (
                <div className="p-5 rounded-xl border border-[#1D5394]/20 bg-[#F8FAFD]">
                    <h4 className="font-medium text-sm text-[#1D1F26] mb-4 flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-[#1D5394]" />
                        {view === 'create' ? 'Create Schema' : `Edit: ${editingSchema?.name}`}
                    </h4>
                    <SchemaForm
                        schema={editingSchema}
                        initial={editingSchema ? undefined : { pageKey, locale }}
                        pageKey={pageKey}
                        locale={locale}
                        templates={templates}
                        pageSchemaTypes={view === 'create' ? pageSchemaTypes : null}
                        onSubmit={view === 'create' ? handleCreate : handleUpdate}
                        onCancel={() => { setView('list'); setEditingSchema(null); }}
                        submitLabel={view === 'create' ? 'Create Schema' : 'Save Changes'}
                    />
                </div>
            )}

            {/* Schema list for page */}
            {view === 'list' && pageKey && (
                <SchemaList
                    schemas={schemas}
                    selectedId={selectedId}
                    onSelect={(s) => { setSelectedId(s.id); setPreviewSchema(s); }}
                    onToggleActive={(s) => void handleToggleActive(s)}
                    onEdit={(s) => { setEditingSchema(s); setView('edit'); }}
                    onDelete={(s) => void handleDelete(s)}
                    onDuplicate={(s) => void handleDuplicate(s)}
                    onValidate={(s) => void handleValidate(s)}
                    canManage={canManage}
                />
            )}

            {/* Template gallery when no page selected */}
            {view === 'list' && !pageKey && (
                <div>
                    <h4 className="text-sm font-semibold text-[#1D1F26] mb-3">Available Templates</h4>
                    <p className="text-xs text-[#5A6A7E] mb-4">
                        Select a page from the Pages &amp; Metadata tab, then switch here to manage its schemas.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {templates.map((t) => (
                            <div
                                key={t.id}
                                className="p-4 rounded-xl border border-[#E2E6EA] bg-white hover:border-[#1D5394]/30 hover:shadow-sm transition-all"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#1D5394]/10 flex items-center justify-center">
                                        <Code2 className="w-4 h-4 text-[#1D5394]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h5 className="font-medium text-sm text-[#1D1F26] truncate">{t.name}</h5>
                                        <p className="text-xs text-[#5A6A7E] mt-0.5 line-clamp-2">{t.description}</p>
                                        <div className="flex flex-wrap gap-1 mt-2">
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#EBF0F8] text-[#1D5394]">{t.type}</span>
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E]">{t.category}</span>
                                            {(t.medicalGuidelines?.length ?? 0) > 0 && (
                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700">
                                                    {t.medicalGuidelines!.length} guideline{t.medicalGuidelines!.length > 1 ? 's' : ''}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Preview drawer */}
            {previewSchema && (
                <SchemaPreviewDrawer
                    schema={previewSchema}
                    onClose={() => { setPreviewSchema(null); setSelectedId(null); }}
                />
            )}
        </div>
    );
}
