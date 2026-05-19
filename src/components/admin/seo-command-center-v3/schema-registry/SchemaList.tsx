'use client';

import {
    CheckCircle,
    XCircle,
    Copy,
    Eye,
    EyeOff,
    Pencil,
    Trash2,
    CopyPlus,
    ShieldCheck,
} from 'lucide-react';
import type { JsonLdSchemaEntry } from '@/features/seo/types/seoCommandCenter';

function cn(...c: (string | boolean | undefined | null)[]) {
    return c.filter(Boolean).join(' ');
}

interface SchemaListProps {
    schemas: JsonLdSchemaEntry[];
    selectedId: string | null;
    onSelect: (schema: JsonLdSchemaEntry) => void;
    onToggleActive: (schema: JsonLdSchemaEntry) => void;
    onEdit: (schema: JsonLdSchemaEntry) => void;
    onDelete: (schema: JsonLdSchemaEntry) => void;
    onDuplicate: (schema: JsonLdSchemaEntry) => void;
    onValidate: (schema: JsonLdSchemaEntry) => void;
    canManage: boolean;
}

export default function SchemaList({
    schemas,
    selectedId,
    onSelect,
    onToggleActive,
    onEdit,
    onDelete,
    onDuplicate,
    onValidate,
    canManage,
}: SchemaListProps) {
    if (schemas.length === 0) {
        return (
            <div className="text-center py-8 text-[#5A6A7E] text-sm">
                No schemas for this page. Add one above.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {schemas.map((schema) => (
                <div
                    key={schema.id}
                    className={cn(
                        'group p-4 rounded-xl border bg-white transition-all cursor-pointer',
                        selectedId === schema.id
                            ? 'border-[#1D5394] ring-1 ring-[#1D5394]/20 shadow-sm'
                            : 'border-[#E2E6EA] hover:border-[#1D5394]/40 hover:shadow-sm'
                    )}
                    onClick={() => onSelect(schema)}
                >
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                            {schema.isActive
                                ? <CheckCircle className="w-4 h-4 text-emerald-500" />
                                : <XCircle className="w-4 h-4 text-[#B0BAC4]" />}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-sm text-[#1D1F26] truncate">{schema.name}</span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E]">
                                    {schema.schemaType}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E] uppercase">
                                    {schema.locale}
                                </span>
                                {schema.validated && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700">
                                        ✓ Valid
                                    </span>
                                )}
                                {schema.aiGenerated && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-violet-50 text-violet-700">
                                        AI
                                    </span>
                                )}
                                {(schema.validationErrors?.length ?? 0) > 0 && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-600">
                                        {schema.validationErrors!.length} issue{schema.validationErrors!.length > 1 ? 's' : ''}
                                    </span>
                                )}
                            </div>
                            <div className="text-xs text-[#8A96A3] mt-0.5">
                                Priority {schema.priority} • {schema.pageKey}
                            </div>
                        </div>

                        {/* Actions — visible on hover */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                            <button
                                onClick={() => {
                                    const text = schema.rawJson || JSON.stringify(schema.jsonLd, null, 2);
                                    void navigator.clipboard.writeText(text);
                                }}
                                title="Copy JSON"
                                className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#5A6A7E] transition-colors"
                                aria-label="Copy JSON"
                            >
                                <Copy className="w-3.5 h-3.5" />
                            </button>
                            {canManage && (
                                <>
                                    <button
                                        onClick={() => onValidate(schema)}
                                        title="Validate"
                                        className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#5A6A7E] transition-colors"
                                        aria-label="Validate schema"
                                    >
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={() => onToggleActive(schema)}
                                        title={schema.isActive ? 'Deactivate' : 'Activate'}
                                        className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#5A6A7E] transition-colors"
                                        aria-label="Toggle active"
                                    >
                                        {schema.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                    <button
                                        onClick={() => onDuplicate(schema)}
                                        title="Duplicate"
                                        className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#5A6A7E] transition-colors"
                                        aria-label="Duplicate schema"
                                    >
                                        <CopyPlus className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={() => onEdit(schema)}
                                        title="Edit"
                                        className="p-1.5 rounded hover:bg-[#EBF0F8] text-[#1D5394] transition-colors"
                                        aria-label="Edit schema"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={() => onDelete(schema)}
                                        title="Delete"
                                        className="p-1.5 rounded hover:bg-red-50 text-red-500 transition-colors"
                                        aria-label="Delete schema"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
