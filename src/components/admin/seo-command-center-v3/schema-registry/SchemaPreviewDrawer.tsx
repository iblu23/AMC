'use client';

import { X, Copy, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import type { JsonLdSchemaEntry } from '@/features/seo/types/seoCommandCenter';

interface SchemaPreviewDrawerProps {
    schema: JsonLdSchemaEntry;
    onClose: () => void;
}

export default function SchemaPreviewDrawer({ schema, onClose }: SchemaPreviewDrawerProps) {
    const json = schema.rawJson || JSON.stringify(schema.jsonLd, null, 2);

    return (
        <div className="fixed inset-y-0 right-0 z-50 w-[480px] bg-white shadow-2xl flex flex-col border-l border-[#E2E6EA]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E6EA]">
                <div>
                    <h3 className="font-semibold text-[#1D1F26] text-sm">{schema.name}</h3>
                    <p className="text-xs text-[#5A6A7E] mt-0.5">
                        {schema.schemaType} · {schema.locale.toUpperCase()} · {schema.pageKey}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => void navigator.clipboard.writeText(json)}
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-[#E2E6EA] hover:bg-[#F4F6F8] transition-colors"
                        aria-label="Copy JSON"
                    >
                        <Copy className="w-3 h-3" />
                        Copy
                    </button>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded hover:bg-[#F4F6F8] transition-colors"
                        aria-label="Close preview"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-auto p-5 space-y-4">
                {/* Status chips */}
                <div className="flex flex-wrap gap-2">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                        schema.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F4F6F8] text-[#5A6A7E]'
                    }`}>
                        <CheckCircle className="w-3 h-3" />
                        {schema.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {schema.validated && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
                            <CheckCircle className="w-3 h-3" />
                            Validated
                        </span>
                    )}
                    {schema.aiGenerated && (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-violet-50 text-violet-700">
                            AI Generated
                        </span>
                    )}
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#F4F6F8] text-[#5A6A7E]">
                        Priority {schema.priority}
                    </span>
                </div>

                {/* Validation errors */}
                {(schema.validationErrors?.length ?? 0) > 0 && (
                    <div className="p-3 bg-amber-50 rounded-lg text-xs text-amber-700 space-y-1">
                        <div className="flex items-center gap-1 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Validation Issues
                        </div>
                        {schema.validationErrors!.map((e, i) => (
                            <div key={i} className="flex items-start gap-1">
                                <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                <span>{e}</span>
                            </div>
                        ))}
                    </div>
                )}

                {/* JSON */}
                <pre className="p-4 rounded-lg bg-[#1D1F26] text-green-400 text-[11px] leading-relaxed overflow-auto font-mono whitespace-pre-wrap break-all">
                    {json}
                </pre>

                {/* Metadata */}
                <div className="text-xs text-[#8A96A3] space-y-0.5">
                    <div>Created: {new Date(schema.createdAt).toLocaleString()}</div>
                    <div>Updated: {new Date(schema.updatedAt).toLocaleString()}</div>
                    {schema.parentSchemaId && <div>Parent ID: {schema.parentSchemaId}</div>}
                </div>
            </div>
        </div>
    );
}
