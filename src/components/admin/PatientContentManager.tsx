import { useState, useEffect, useCallback, useRef } from 'react';
import { adminApi, type PatientContent, type PatientContentType } from '../../services/adminApi';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Eye,
    EyeOff,
    Search,
    FileText,
    ClipboardList,
    Bed,
    Coffee,
    CreditCard,
    Heart,
    HelpCircle,
    Download,
    BookOpen,
    ArrowUp,
    ArrowDown,
    Languages,
    ChevronDown,
} from 'lucide-react';
import AIFormFillButton from './AIFormFillButton';
import AdminStatusPanel from './AdminStatusPanel';
import TranslationTabs from './TranslationTabs';
import SeoSentinel from './SeoSentinel';
import { buildSeoSentinelReport, type SeoSentinelReport } from '../../lib/seoSentinel';

const CONTENT_TYPES: { value: PatientContentType; label: string; icon: typeof FileText }[] = [
    { value: 'guide', label: 'Poradnik medyczny', icon: BookOpen },
    { value: 'preparation', label: 'Instrukcje przygotowawcze', icon: ClipboardList },
    { value: 'faq', label: 'FAQ', icon: HelpCircle },
    { value: 'resource', label: 'Zasób do pobrania', icon: Download },
];

const CATEGORIES = [
    { value: 'before-visit', label: 'Przed wizytą' },
    { value: 'post-op', label: 'Po zabiegu' },
    { value: 'stay', label: 'Pobyt w klinice' },
    { value: 'finance', label: 'Finansowanie' },
    { value: 'general', label: 'Ogólne' },
];

const ICON_OPTIONS = [
    { value: 'ClipboardList', label: 'Lista kontrolna', Icon: ClipboardList },
    { value: 'Bed', label: 'Łóżko', Icon: Bed },
    { value: 'Coffee', label: 'Kawa / Pobyt', Icon: Coffee },
    { value: 'CreditCard', label: 'Karta / Finanse', Icon: CreditCard },
    { value: 'Heart', label: 'Serce / Opieka', Icon: Heart },
    { value: 'FileText', label: 'Dokument', Icon: FileText },
    { value: 'HelpCircle', label: 'Pomoc / FAQ', Icon: HelpCircle },
    { value: 'BookOpen', label: 'Poradnik', Icon: BookOpen },
    { value: 'Download', label: 'Pobieranie', Icon: Download },
];

/** Item count above which the content list is virtualized. */
const VIRTUALIZE_CONTENT_THRESHOLD = 30;

/** Max visible height (px) of the virtualized content list. */
const VIRTUALIZED_CONTENT_HEIGHT = 700;

/** Estimated single-item height (px) for initial virtualizer layout. */
const CONTENT_ITEM_ESTIMATE_HEIGHT = 80;

const emptyForm = {
    content_type: 'guide' as PatientContentType,
    title: '',
    slug: '',
    summary: '',
    content: '',
    icon_key: 'ClipboardList',
    category: 'general',
    file_url: '',
    file_name: '',
    image_url: '',
    order_index: 0,
    is_published: 0,
    seo_metadata: {
        seoTitle: '',
        metaDescription: '',
        focusKeyword: '',
        schemaMarkup: '',
        hreflangOverrides: '',
    },
};

const SEO_PREVIEW_BASE_URL =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || 'https://artmedicalcenter.com';

function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãä]/g, 'a')
        .replace(/[ćçč]/g, 'c')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[łl]/g, 'l')
        .replace(/[ńñ]/g, 'n')
        .replace(/[óòôõö]/g, 'o')
        .replace(/[śšş]/g, 's')
        .replace(/[üùúû]/g, 'u')
        .replace(/[żźž]/g, 'z')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function getIconComponent(iconKey: string) {
    const found = ICON_OPTIONS.find((o) => o.value === iconKey);
    return found ? found.Icon : FileText;
}

function formatJsonForTextarea(value: unknown): string {
    if (value == null) return '';

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return '';
        try {
            return JSON.stringify(JSON.parse(trimmed), null, 2);
        } catch {
            return value;
        }
    }

    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return '';
    }
}

function parseJsonTextarea(
    value: string
): { ok: true; parsed: unknown | undefined } | { ok: false; message: string } {
    const trimmed = value.trim();
    if (!trimmed) return { ok: true, parsed: undefined };

    try {
        return { ok: true, parsed: JSON.parse(trimmed) };
    } catch {
        return { ok: false, message: 'Nieprawidłowy JSON w ustawieniach SEO' };
    }
}

function buildPatientContentSchema(formData: typeof emptyForm): Record<string, unknown> {
    const resolvedSlug = formData.slug || generateSlug(formData.title || 'wpis');
    const canonicalPath = `/dla-pacjentow/${resolvedSlug}`;
    const canonicalUrl = `${SEO_PREVIEW_BASE_URL.replace(/\/$/, '')}${canonicalPath}`;
    const schemaType =
        formData.content_type === 'faq'
            ? 'FAQPage'
            : formData.content_type === 'preparation'
              ? 'HowTo'
              : 'MedicalWebPage';

    return {
        '@context': 'https://schema.org',
        '@type': schemaType,
        '@id': `${canonicalUrl}#patient-content`,
        identifier: `patient-content-${resolvedSlug}`,
        name: formData.title || 'Treść dla pacjentów',
        headline: formData.title || 'Treść dla pacjentów',
        description:
            formData.seo_metadata.metaDescription ||
            formData.summary ||
            'Informacje dla pacjentów Art Medical Center',
        url: canonicalUrl,
        inLanguage: 'pl-PL',
        publisher: {
            '@type': 'MedicalClinic',
            name: 'Art Medical Center',
            url: SEO_PREVIEW_BASE_URL,
        },
    };
}

function buildPatientContentHreflangOverrides(formData: typeof emptyForm): Record<string, string> {
    const resolvedSlug = formData.slug || generateSlug(formData.title || 'wpis');
    const path = `/dla-pacjentow/${resolvedSlug}`;

    return {
        pl: `/pl${path}`,
        en: `/en${path}`,
        de: `/de${path}`,
        'x-default': `/pl${path}`,
    };
}

function PreviewCard({ data }: { data: typeof emptyForm }) {
    const IconComp = getIconComponent(data.icon_key);
    const categoryLabel = CATEGORIES.find((c) => c.value === data.category)?.label || data.category;

    return (
        <div className="border border-[#DDE2E8] rounded-2xl p-6 bg-white">
            <div className="text-xs font-semibold text-[#1D5394] uppercase tracking-wider mb-4">
                Podgląd karty
            </div>
            <div className="group relative bg-white p-6 rounded-2xl text-center border border-primary/10 ring-2 ring-primary/5">
                <div className="w-14 h-14 bg-slate-100 text-primary rounded-xl flex items-center justify-center mx-auto mb-4 ring-1 ring-primary/10">
                    <IconComp size={28} />
                </div>
                <h3 className="font-semibold text-lg text-primary mb-2 uppercase tracking-wide">
                    {data.title || 'Tytuł'}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                    {data.summary || 'Opis podsumowania...'}
                </p>
                {categoryLabel && (
                    <span className="inline-block mt-3 text-xs bg-[#EAF1FB] text-[#1D5394] px-3 py-1 rounded-full">
                        {categoryLabel}
                    </span>
                )}
                {data.is_published ? (
                    <span className="inline-block mt-3 ml-2 text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full">
                        Opublikowany
                    </span>
                ) : (
                    <span className="inline-block mt-3 ml-2 text-xs bg-amber-50 text-amber-700 px-3 py-1 rounded-full">
                        Szkic
                    </span>
                )}
            </div>
            {data.content && (
                <div className="mt-4 border-t border-[#E2E6EA] pt-4">
                    <div className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wider mb-2">
                        Podgląd treści
                    </div>
                    <div
                        className="prose prose-sm max-w-none text-[#3A4A5E]"
                        dangerouslySetInnerHTML={{ __html: data.content.replace(/\n/g, '<br/>') }}
                    />
                </div>
            )}
        </div>
    );
}

/* ---------- Virtualized content items list ---------- */

interface ContentItemsListProps {
    items: PatientContent[];
    getIconComponent: (key: string) => React.ComponentType<{ size?: number; className?: string }>;
    handleReorder: (id: number, direction: 'up' | 'down') => void;
    handleTogglePublish: (item: PatientContent) => void;
    handleDelete: (id: number) => void;
    openEdit: (item: PatientContent) => void;
    showTranslations: number | null;
    setShowTranslations: (id: number | null) => void;
}

function ContentItemsList({
    items,
    getIconComponent,
    handleReorder,
    handleTogglePublish,
    handleDelete,
    openEdit,
    showTranslations,
    setShowTranslations,
}: ContentItemsListProps) {
    const parentRef = useRef<HTMLDivElement>(null);
    const isVirtualized = items.length > VIRTUALIZE_CONTENT_THRESHOLD;

    const virtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => CONTENT_ITEM_ESTIMATE_HEIGHT,
        overscan: 5,
        getItemKey: (index) => items[index].id,
        enabled: isVirtualized,
    });

    const renderItem = (item: PatientContent, idx: number) => {
        const IconComp = getIconComponent(item.icon_key || 'FileText');
        const typeLabel =
            CONTENT_TYPES.find((ct) => ct.value === item.content_type)?.label || item.content_type;
        const catLabel = CATEGORIES.find((c) => c.value === item.category)?.label || item.category;

        return (
            <div key={item.id}>
                <div className="bg-white border border-[#E2E6EA] rounded-xl p-4 flex items-center gap-4 hover:border-[#1D5394]/30 transition-colors">
                    <div className="w-10 h-10 bg-[#EAF1FB] rounded-lg flex items-center justify-center flex-shrink-0">
                        <IconComp size={20} className="text-[#1D5394]" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                            <h3 className="font-medium text-[#1A2332] truncate">{item.title}</h3>
                            {item.is_published ? (
                                <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full flex-shrink-0">
                                    Opublikowany
                                </span>
                            ) : (
                                <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full flex-shrink-0">
                                    Szkic
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#8FA0B4]">
                            <span className="bg-[#F0F4F8] px-2 py-0.5 rounded">{typeLabel}</span>
                            {catLabel && (
                                <span className="bg-[#F0F4F8] px-2 py-0.5 rounded">{catLabel}</span>
                            )}
                            <span>#{item.order_index}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                            onClick={() => handleReorder(item.id, 'up')}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg hover:bg-[#F0F4F8] text-[#8FA0B4] disabled:opacity-30"
                            title="W górę"
                        >
                            <ArrowUp size={16} />
                        </button>
                        <button
                            onClick={() => handleReorder(item.id, 'down')}
                            disabled={idx === items.length - 1}
                            className="p-1.5 rounded-lg hover:bg-[#F0F4F8] text-[#8FA0B4] disabled:opacity-30"
                            title="W dół"
                        >
                            <ArrowDown size={16} />
                        </button>
                        <button
                            onClick={() => handleTogglePublish(item)}
                            className="p-1.5 rounded-lg hover:bg-[#F0F4F8] text-[#8FA0B4]"
                            title={item.is_published ? 'Cofnij publikację' : 'Opublikuj'}
                        >
                            {item.is_published ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                        <button
                            onClick={() =>
                                setShowTranslations(showTranslations === item.id ? null : item.id)
                            }
                            className="p-1.5 rounded-lg hover:bg-[#F0F4F8] text-[#8FA0B4]"
                            title="Tłumaczenia"
                        >
                            <Languages size={16} />
                        </button>
                        <button
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-lg hover:bg-[#EAF1FB] text-[#1D5394]"
                            title="Edytuj"
                        >
                            <Edit2 size={16} />
                        </button>
                        <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                            title="Usuń"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>
                {showTranslations === item.id && (
                    <div className="mt-2 ml-14">
                        <TranslationTabs
                            entityType="patient_content"
                            entityId={item.id}
                            fields={[
                                { key: 'title', label: 'Tytuł', type: 'text' },
                                { key: 'summary', label: 'Podsumowanie', type: 'textarea' },
                                { key: 'content', label: 'Treść', type: 'textarea' },
                                { key: 'seo_title', label: '🔍 Tytuł SEO', type: 'text' },
                                {
                                    key: 'seo_description',
                                    label: '🔍 Meta description',
                                    type: 'textarea',
                                },
                            ]}
                            sourceValues={{
                                title: item.title,
                                summary: item.summary || '',
                                content: item.content || '',
                                seo_title: item.seo_metadata?.seoTitle || '',
                                seo_description: item.seo_metadata?.metaDescription || '',
                            }}
                        />
                    </div>
                )}
            </div>
        );
    };

    if (!isVirtualized) {
        return <div className="space-y-3">{items.map((item, idx) => renderItem(item, idx))}</div>;
    }

    const virtualItems = virtualizer.getVirtualItems();

    return (
        <div
            ref={parentRef}
            className="overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
            style={{ maxHeight: VIRTUALIZED_CONTENT_HEIGHT }}
        >
            <div
                style={{
                    height: `${virtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                }}
            >
                {virtualItems.map((virtualRow) => {
                    const item = items[virtualRow.index];
                    return (
                        <div
                            key={virtualRow.key}
                            ref={virtualizer.measureElement}
                            data-index={virtualRow.index}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${virtualRow.start}px)`,
                                paddingBottom: '0.75rem',
                            }}
                        >
                            {renderItem(item, virtualRow.index)}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function PatientContentManager() {
    const [items, setItems] = useState<PatientContent[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [editing, setEditing] = useState<PatientContent | null>(null);
    const [formData, setFormData] = useState({ ...emptyForm });
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [filterType, setFilterType] = useState<string>('');
    const [filterCategory, setFilterCategory] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showTranslations, setShowTranslations] = useState<number | null>(null);
    const [seoSentinelReport, setSeoSentinelReport] = useState<SeoSentinelReport | null>(null);
    const [schemaInjected, setSchemaInjected] = useState(false);
    const [hreflangInjected, setHreflangInjected] = useState(false);

    const loadItems = useCallback(async () => {
        try {
            const res = await adminApi.getPatientContent({ published: false, limit: 200 });
            if (res.data) setItems(res.data);
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Nie udało się załadować danych',
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadItems();
    }, [loadItems]);

    const handleTitleChange = (title: string) => {
        const updates: Partial<typeof formData> = { title };
        if (!editing) {
            updates.slug = generateSlug(title);
        }
        setFormData((prev) => ({ ...prev, ...updates }));
    };

    const openCreate = () => {
        setEditing(null);
        setFormData({ ...emptyForm });
        setSchemaInjected(false);
        setHreflangInjected(false);
        setShowForm(true);
        setShowPreview(false);
    };

    const openEdit = (item: PatientContent) => {
        setEditing(item);
        setFormData({
            content_type: item.content_type,
            title: item.title,
            slug: item.slug,
            summary: item.summary || '',
            content: item.content || '',
            icon_key: item.icon_key || 'ClipboardList',
            category: item.category || 'general',
            file_url: item.file_url || '',
            file_name: item.file_name || '',
            image_url: item.image_url || '',
            order_index: item.order_index,
            is_published: item.is_published,
            seo_metadata: {
                seoTitle: (item.seo_metadata as Record<string, string>)?.seoTitle || '',
                metaDescription:
                    (item.seo_metadata as Record<string, string>)?.metaDescription || '',
                focusKeyword: (item.seo_metadata as Record<string, string>)?.focusKeyword || '',
                schemaMarkup: formatJsonForTextarea(
                    (item.seo_metadata as Record<string, unknown>)?.schemaMarkup
                ),
                hreflangOverrides: formatJsonForTextarea(
                    (item.seo_metadata as Record<string, unknown>)?.hreflangOverrides
                ),
            },
        });
        setSchemaInjected(false);
        setHreflangInjected(false);
        setShowForm(true);
        setShowPreview(false);
    };

    const handleSave = async () => {
        if (!formData.title.trim()) {
            setSaveStatus({ type: 'error', message: 'Tytuł jest wymagany' });
            return;
        }

        if (formData.is_published === 1 && seoSentinelReport && !seoSentinelReport.canPublish) {
            setSaveStatus({
                type: 'error',
                message: 'Publikacja zablokowana: popraw błędy SEO Sentinel przed zapisaniem.',
            });
            return;
        }

        setSaving(true);
        setSaveStatus(null);

        try {
            const parsedSchema = parseJsonTextarea(formData.seo_metadata.schemaMarkup);
            if (!parsedSchema.ok) {
                setSaveStatus({ type: 'error', message: parsedSchema.message });
                return;
            }

            const parsedHreflang = parseJsonTextarea(formData.seo_metadata.hreflangOverrides);
            if (!parsedHreflang.ok) {
                setSaveStatus({ type: 'error', message: parsedHreflang.message });
                return;
            }

            const seoMetadataPayload: Record<string, unknown> = {};
            if (formData.seo_metadata.seoTitle.trim()) {
                seoMetadataPayload.seoTitle = formData.seo_metadata.seoTitle.trim();
            }
            if (formData.seo_metadata.metaDescription.trim()) {
                seoMetadataPayload.metaDescription = formData.seo_metadata.metaDescription.trim();
            }
            if (formData.seo_metadata.focusKeyword.trim()) {
                seoMetadataPayload.focusKeyword = formData.seo_metadata.focusKeyword.trim();
            }
            if (parsedSchema.parsed !== undefined) {
                seoMetadataPayload.schemaMarkup = parsedSchema.parsed;
            }
            if (parsedHreflang.parsed !== undefined) {
                seoMetadataPayload.hreflangOverrides = parsedHreflang.parsed;
            }

            const payload = {
                content_type: formData.content_type,
                title: formData.title.trim(),
                slug: formData.slug.trim() || generateSlug(formData.title),
                summary: formData.summary.trim() || undefined,
                content: formData.content.trim() || undefined,
                icon_key: formData.icon_key || undefined,
                category: formData.category || undefined,
                file_url: formData.file_url.trim() || undefined,
                file_name: formData.file_name.trim() || undefined,
                image_url: formData.image_url.trim() || undefined,
                order_index: formData.order_index,
                is_published: formData.is_published,
                seo_metadata:
                    Object.keys(seoMetadataPayload).length > 0 ? seoMetadataPayload : undefined,
            };

            if (editing) {
                await adminApi.updatePatientContent(editing.id, payload);
                setSaveStatus({ type: 'success', message: 'Zapisano zmiany' });
            } else {
                await adminApi.createPatientContent(payload);
                setSaveStatus({ type: 'success', message: 'Utworzono nowy wpis' });
            }

            setShowForm(false);
            setEditing(null);
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Nie udało się zapisać',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Czy na pewno chcesz usunąć ten wpis?')) return;
        try {
            await adminApi.deletePatientContent(id);
            setSaveStatus({ type: 'success', message: 'Usunięto wpis' });
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Nie udało się usunąć',
            });
        }
    };

    const handleTogglePublish = async (item: PatientContent) => {
        try {
            await adminApi.updatePatientContent(item.id, {
                is_published: item.is_published ? 0 : 1,
            });
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Nie udało się zmienić statusu',
            });
        }
    };

    const handleReorder = async (id: number, direction: 'up' | 'down') => {
        const idx = items.findIndex((i) => i.id === id);
        if (idx < 0) return;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= items.length) return;

        try {
            await Promise.all([
                adminApi.updatePatientContent(items[idx].id, {
                    order_index: items[swapIdx].order_index,
                }),
                adminApi.updatePatientContent(items[swapIdx].id, {
                    order_index: items[idx].order_index,
                }),
            ]);
            await loadItems();
        } catch (err) {
            setSaveStatus({
                type: 'error',
                message: err instanceof Error ? err.message : 'Nie udało się zmienić kolejności',
            });
        }
    };

    const handleAIFill = (data: Record<string, string | number>) => {
        setFormData((prev) => ({
            ...prev,
            title: data.title ? String(data.title) : prev.title,
            summary: data.summary ? String(data.summary) : prev.summary,
            content: data.content ? String(data.content) : prev.content,
            category: data.category ? String(data.category) : prev.category,
            icon_key: data.icon_key ? String(data.icon_key) : prev.icon_key,
            slug: data.title ? generateSlug(String(data.title)) : prev.slug,
            seo_metadata: {
                ...prev.seo_metadata,
                seoTitle: data.seoTitle ? String(data.seoTitle) : prev.seo_metadata.seoTitle,
                metaDescription: data.metaDescription
                    ? String(data.metaDescription)
                    : prev.seo_metadata.metaDescription,
                focusKeyword: data.focusKeyword
                    ? String(data.focusKeyword)
                    : prev.seo_metadata.focusKeyword,
            },
        }));
    };

    const handleInjectSchemaMarkup = () => {
        const schema = buildPatientContentSchema(formData);
        setFormData((prev) => ({
            ...prev,
            seo_metadata: {
                ...prev.seo_metadata,
                schemaMarkup: JSON.stringify(schema, null, 2),
            },
        }));
        setSchemaInjected(true);
        window.setTimeout(() => setSchemaInjected(false), 1800);
    };

    const handleFormatSchemaMarkup = () => {
        const current = formData.seo_metadata.schemaMarkup;
        const parsed = parseJsonTextarea(current);
        if (!parsed.ok) {
            setSaveStatus({ type: 'error', message: parsed.message });
            return;
        }

        if (parsed.parsed === undefined) {
            return;
        }

        setFormData((prev) => ({
            ...prev,
            seo_metadata: {
                ...prev.seo_metadata,
                schemaMarkup: JSON.stringify(parsed.parsed, null, 2),
            },
        }));
    };

    const handleInjectHreflangEverywhere = async () => {
        const resolvedSlug = formData.slug || generateSlug(formData.title || 'wpis');
        if (!formData.slug && resolvedSlug) {
            setFormData((prev) => ({ ...prev, slug: resolvedSlug }));
        }

        const overrides = buildPatientContentHreflangOverrides({
            ...formData,
            slug: resolvedSlug,
        });

        const report = buildSeoSentinelReport({
            profile: 'patient-content',
            metaTitle: formData.seo_metadata.seoTitle,
            metaDescription: formData.seo_metadata.metaDescription,
            h1: formData.title,
            slug: resolvedSlug,
            canonicalUrl: `/dla-pacjentow/${resolvedSlug}`,
            schemaMarkup: formData.seo_metadata.schemaMarkup,
            hreflangOverrides: overrides,
            locales: ['pl', 'en', 'de'],
        });

        setFormData((prev) => ({
            ...prev,
            seo_metadata: {
                ...prev.seo_metadata,
                hreflangOverrides: JSON.stringify(overrides, null, 2),
            },
        }));

        try {
            await navigator.clipboard.writeText(report.hreflangSnippet);
            setHreflangInjected(true);
            window.setTimeout(() => setHreflangInjected(false), 1800);
        } catch {
            setHreflangInjected(false);
        }
    };

    const filteredItems = items.filter((item) => {
        if (filterType && item.content_type !== filterType) return false;
        if (filterCategory && item.category !== filterCategory) return false;
        if (
            searchQuery &&
            !item.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !(item.summary || '').toLowerCase().includes(searchQuery.toLowerCase())
        )
            return false;
        return true;
    });

    if (loading) {
        return (
            <div className="space-y-4" aria-busy="true">
                <div className="h-12 rounded-xl animate-pulse bg-[#EAF1FB]/60" />
                <div className="h-40 rounded-xl animate-pulse bg-[#F7F9FB]" />
                <div className="h-40 rounded-xl animate-pulse bg-[#F7F9FB]" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Status alert */}
            {saveStatus && (
                <AdminStatusPanel
                    status={saveStatus.type}
                    message={saveStatus.message}
                    title={
                        saveStatus.type === 'success' ? 'Treść zapisana' : 'Treść wymaga korekty'
                    }
                    onDismiss={() => setSaveStatus(null)}
                />
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Treści dla pacjentów</h2>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Zarządzaj poradnikami, instrukcjami, FAQ i zasobami do pobrania
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#1D5394] text-white rounded-xl hover:bg-[#174680] transition-colors font-medium text-sm"
                >
                    <Plus size={18} />
                    Nowy wpis
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
                <div className="relative">
                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                    />
                    <input
                        type="text"
                        placeholder="Szukaj..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-4 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent w-56"
                    />
                </div>
                <div className="relative">
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="appearance-none pl-3 pr-8 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] bg-white"
                    >
                        <option value="">Wszystkie typy</option>
                        {CONTENT_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        size={14}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8FA0B4] pointer-events-none"
                    />
                </div>
                <div className="relative">
                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="appearance-none pl-3 pr-8 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] bg-white"
                    >
                        <option value="">Wszystkie kategorie</option>
                        {CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        size={14}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8FA0B4] pointer-events-none"
                    />
                </div>
            </div>

            {/* Items list */}
            {filteredItems.length === 0 ? (
                <div className="text-center py-16 text-[#8FA0B4]">
                    <FileText size={48} className="mx-auto mb-4 opacity-40" />
                    <p className="font-medium">Brak treści dla pacjentów</p>
                    <p className="text-sm mt-1">
                        Kliknij &quot;Nowy wpis&quot; aby dodać pierwszą treść.
                    </p>
                </div>
            ) : (
                <ContentItemsList
                    items={filteredItems}
                    getIconComponent={getIconComponent}
                    handleReorder={handleReorder}
                    handleTogglePublish={handleTogglePublish}
                    handleDelete={handleDelete}
                    openEdit={openEdit}
                    showTranslations={showTranslations}
                    setShowTranslations={setShowTranslations}
                />
            )}

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-[60] p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl my-8">
                        {/* Modal header */}
                        <div className="p-5 border-b border-[#E2E6EA] flex justify-between items-center bg-[#F7F9FB] rounded-t-2xl">
                            <div>
                                <h3 className="text-lg font-bold text-[#1A2332]">
                                    {editing ? 'Edytuj wpis' : 'Nowy wpis dla pacjenta'}
                                </h3>
                                <p className="text-xs text-[#5A6A7E] mt-0.5">
                                    {editing
                                        ? 'Zmień treść i zapisz'
                                        : 'Wypełnij formularz lub użyj AI'}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <AIFormFillButton
                                    formType="patient_content"
                                    onFill={handleAIFill}
                                />
                                <button
                                    onClick={() => setShowPreview(!showPreview)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                        showPreview
                                            ? 'bg-[#EAF1FB] border-[#1D5394]/30 text-[#1D5394]'
                                            : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                                    }`}
                                >
                                    <Eye size={14} />
                                    Podgląd
                                </button>
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditing(null);
                                    }}
                                    className="p-2 hover:bg-white/80 rounded-lg transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {/* Left: Form */}
                                <div className="space-y-4">
                                    {/* Content type */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Typ treści *
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {CONTENT_TYPES.map((ct) => (
                                                <button
                                                    key={ct.value}
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            content_type: ct.value,
                                                        }))
                                                    }
                                                    className={`flex items-center gap-2 p-2.5 text-sm rounded-lg border transition-colors ${
                                                        formData.content_type === ct.value
                                                            ? 'bg-[#EAF1FB] border-[#1D5394]/30 text-[#1D5394] font-medium'
                                                            : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                                                    }`}
                                                >
                                                    <ct.icon size={16} />
                                                    {ct.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Title */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Tytuł *
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.title}
                                            onChange={(e) => handleTitleChange(e.target.value)}
                                            placeholder="np. Przygotowanie do zabiegu"
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                        />
                                    </div>

                                    {/* Slug */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Slug (URL)
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.slug}
                                            onChange={(e) =>
                                                setFormData((p) => ({ ...p, slug: e.target.value }))
                                            }
                                            placeholder="przygotowanie-do-zabiegu"
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent font-mono"
                                        />
                                    </div>

                                    {/* Category */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Kategoria
                                        </label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    category: e.target.value,
                                                }))
                                            }
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] bg-white"
                                        >
                                            {CATEGORIES.map((c) => (
                                                <option key={c.value} value={c.value}>
                                                    {c.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Icon */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Ikona
                                        </label>
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {ICON_OPTIONS.map((opt) => (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            icon_key: opt.value,
                                                        }))
                                                    }
                                                    className={`flex items-center gap-1.5 p-2 text-xs rounded-lg border transition-colors ${
                                                        formData.icon_key === opt.value
                                                            ? 'bg-[#EAF1FB] border-[#1D5394]/30 text-[#1D5394]'
                                                            : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                                                    }`}
                                                >
                                                    <opt.Icon size={14} />
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Summary */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Podsumowanie (widoczne na karcie)
                                        </label>
                                        <textarea
                                            value={formData.summary}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    summary: e.target.value,
                                                }))
                                            }
                                            rows={6}
                                            placeholder="Krótki opis widoczny na stronie pacjenta..."
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                        />
                                    </div>

                                    {/* Content */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            Treść szczegółowa
                                        </label>
                                        <textarea
                                            value={formData.content}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    content: e.target.value,
                                                }))
                                            }
                                            rows={16}
                                            placeholder="Pełna treść artykułu / poradnika..."
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent resize-y"
                                        />
                                    </div>

                                    {/* Resource fields */}
                                    {formData.content_type === 'resource' && (
                                        <div className="space-y-3 p-3 bg-[#F7F9FB] rounded-lg border border-[#E2E6EA]">
                                            <div className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-wider">
                                                Zasób do pobrania
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    URL pliku
                                                </label>
                                                <input
                                                    type="url"
                                                    value={formData.file_url}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            file_url: e.target.value,
                                                        }))
                                                    }
                                                    placeholder="https://..."
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Nazwa pliku
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.file_name}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            file_name: e.target.value,
                                                        }))
                                                    }
                                                    placeholder="instrukcja-pooperacyjna.pdf"
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Image URL */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                            URL obrazka (opcjonalny)
                                        </label>
                                        <input
                                            type="url"
                                            value={formData.image_url}
                                            onChange={(e) =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    image_url: e.target.value,
                                                }))
                                            }
                                            placeholder="https://..."
                                            className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                        />
                                    </div>

                                    {/* SEO */}
                                    <details className="border border-[#E2E6EA] rounded-lg">
                                        <summary className="px-3 py-2.5 text-sm font-medium text-[#1A2332] cursor-pointer hover:bg-[#F7F9FB]">
                                            Ustawienia SEO
                                        </summary>
                                        <div className="p-3 space-y-3 border-t border-[#E2E6EA]">
                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Tytuł SEO
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.seo_metadata.seoTitle}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            seo_metadata: {
                                                                ...p.seo_metadata,
                                                                seoTitle: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    placeholder="Tytuł strony w wynikach Google"
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Meta opis
                                                </label>
                                                <textarea
                                                    value={formData.seo_metadata.metaDescription}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            seo_metadata: {
                                                                ...p.seo_metadata,
                                                                metaDescription: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    rows={5}
                                                    placeholder="Opis wyświetlany w Google"
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] resize-y"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Słowo kluczowe
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.seo_metadata.focusKeyword}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            seo_metadata: {
                                                                ...p.seo_metadata,
                                                                focusKeyword: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    placeholder="np. przygotowanie do zabiegu"
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                                />
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleInjectSchemaMarkup}
                                                    className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                                >
                                                    {schemaInjected
                                                        ? 'Inject Schema.org JSON ✓'
                                                        : 'Inject Schema.org JSON'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleInjectHreflangEverywhere()
                                                    }
                                                    className="px-3 py-1.5 rounded-full border border-[#CEA277]/30 bg-gradient-to-r from-[#CEA277]/5 to-[#CEA277]/10 text-xs text-[#2D202C] inline-flex items-center gap-1.5 hover:from-[#CEA277]/10 hover:to-[#CEA277]/20 transition-all"
                                                >
                                                    {hreflangInjected
                                                        ? 'Hreflang Injectjon everywhere ✓'
                                                        : 'Hreflang Injectjon everywhere'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleFormatSchemaMarkup}
                                                    className="px-3 py-1.5 rounded-full border border-[#DDE2E8] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F0F4F8] transition-colors"
                                                >
                                                    Format JSON
                                                </button>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Schema Markup (JSON-LD)
                                                </label>
                                                <textarea
                                                    value={formData.seo_metadata.schemaMarkup}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            seo_metadata: {
                                                                ...p.seo_metadata,
                                                                schemaMarkup: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    rows={8}
                                                    placeholder='{"@context":"https://schema.org","@type":"MedicalWebPage"}'
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] resize-y font-mono"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-[#1A2332] mb-1">
                                                    Hreflang Overrides (JSON)
                                                </label>
                                                <textarea
                                                    value={formData.seo_metadata.hreflangOverrides}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            seo_metadata: {
                                                                ...p.seo_metadata,
                                                                hreflangOverrides: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    rows={5}
                                                    placeholder='{"pl":"/pl/dla-pacjentow/...","en":"/en/dla-pacjentow/..."}'
                                                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] resize-y font-mono"
                                                />
                                            </div>
                                        </div>
                                    </details>

                                    {/* Order + Publish */}
                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-sm font-medium text-[#1A2332] mb-1.5">
                                                Kolejność
                                            </label>
                                            <input
                                                type="number"
                                                value={formData.order_index}
                                                onChange={(e) =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        order_index: parseInt(e.target.value) || 0,
                                                    }))
                                                }
                                                className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394]"
                                            />
                                        </div>
                                        <div className="flex-1 flex items-end">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.is_published === 1}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            is_published: e.target.checked ? 1 : 0,
                                                        }))
                                                    }
                                                    className="w-4 h-4 rounded border-[#DDE2E8] text-[#1D5394] focus:ring-[#1D5394]"
                                                />
                                                <span className="text-sm font-medium text-[#1A2332]">
                                                    Opublikuj
                                                </span>
                                            </label>
                                        </div>
                                    </div>

                                    <SeoSentinel
                                        input={{
                                            profile: 'patient-content',
                                            isDraft: formData.is_published !== 1,
                                            metaTitle: formData.seo_metadata.seoTitle,
                                            metaDescription: formData.seo_metadata.metaDescription,
                                            h1: formData.title,
                                            slug: formData.slug,
                                            canonicalUrl: `/dla-pacjentow/${formData.slug || 'wpis'}`,
                                            schemaMarkup: formData.seo_metadata.schemaMarkup,
                                            hreflangOverrides:
                                                formData.seo_metadata.hreflangOverrides,
                                            schemaExpectedTypes: ['WebPage'],
                                            locales: ['pl', 'en', 'de'],
                                        }}
                                        onReportChange={setSeoSentinelReport}
                                    />
                                </div>

                                {/* Right: Preview */}
                                {showPreview && (
                                    <div className="space-y-4">
                                        <PreviewCard data={formData} />
                                    </div>
                                )}
                            </div>

                            {/* Translations Card — only available when editing an existing item */}
                            {editing && (
                                <div className="bg-white rounded-xl border border-[#E2E6EA] shadow-sm p-5">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Languages size={18} className="text-[#1D5394]" />
                                        <h3 className="text-base font-semibold text-[#1A2332]">
                                            Tłumaczenia
                                        </h3>
                                        <span className="ml-auto text-xs text-[#5A6A7E]">
                                            Treści widoczne dla pacjentów w każdym języku
                                        </span>
                                    </div>
                                    <p className="mb-4 text-sm text-[#5A6A7E]">
                                        Użyj przycisku <strong>Auto-tłumacz (Hugging Face)</strong>,
                                        aby automatycznie przetłumaczyć wpis na angielski i
                                        niemiecki, a następnie przejrzyj i zatwierdź każde pole.
                                    </p>
                                    <TranslationTabs
                                        entityType="patient_content"
                                        entityId={editing.id}
                                        fields={[
                                            {
                                                key: 'title',
                                                label: '📋 Tytuł',
                                                type: 'text',
                                                placeholder: 'Tytuł widoczny na karcie pacjenta',
                                            },
                                            {
                                                key: 'summary',
                                                label: '📝 Podsumowanie (karta pacjenta)',
                                                type: 'textarea',
                                                placeholder: 'Krótki opis widoczny na liście',
                                            },
                                            {
                                                key: 'content',
                                                label: '📄 Treść szczegółowa',
                                                type: 'textarea',
                                                placeholder: 'Pełna treść artykułu / poradnika',
                                            },
                                            {
                                                key: 'seo_title',
                                                label: '🔍 Tytuł SEO — zakładka + wyniki Google',
                                                type: 'text',
                                                placeholder:
                                                    'Tytuł strony w wynikach wyszukiwania (max 60 znaków)',
                                            },
                                            {
                                                key: 'seo_description',
                                                label: '🔍 Meta description — opis pod tytułem w Google',
                                                type: 'textarea',
                                                placeholder:
                                                    'Krótki opis w wynikach wyszukiwania (max 160 znaków)',
                                            },
                                        ]}
                                        sourceValues={{
                                            title: formData.title,
                                            summary: formData.summary,
                                            content: formData.content,
                                            seo_title: formData.seo_metadata.seoTitle,
                                            seo_description: formData.seo_metadata.metaDescription,
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Modal footer */}
                        <div className="p-5 border-t border-[#E2E6EA] flex justify-end gap-3 bg-[#F7F9FB] rounded-b-2xl">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setEditing(null);
                                }}
                                className="px-4 py-2 text-sm text-[#5A6A7E] hover:bg-white rounded-lg transition-colors border border-[#DDE2E8]"
                            >
                                Anuluj
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSave()}
                                disabled={saving || !formData.title.trim()}
                                className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50 transition-colors"
                            >
                                <Save size={16} />
                                {saving ? 'Zapisywanie...' : editing ? 'Zapisz zmiany' : 'Utwórz'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
