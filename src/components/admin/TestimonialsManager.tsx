import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import { adminApi, type Testimonial } from '../../services/adminApi';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Save,
    Eye,
    EyeOff,
    Star,
    Languages,
    Upload,
    RefreshCw,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    CheckCircle,
} from 'lucide-react';

const SOURCES = ['manual', 'staff', 'ZnanyLekarz', 'Google'] as const;

function StarRating({
    value,
    onChange,
    readonly = false,
}: {
    value: number;
    onChange?: (v: number) => void;
    readonly?: boolean;
}) {
    return (
        <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={readonly}
                    onClick={() => onChange?.(star)}
                    className={`transition-colors ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'}`}
                >
                    <Star
                        size={18}
                        className={
                            star <= value ? 'text-yellow-400 fill-yellow-400' : 'text-[#8FA0B4]'
                        }
                    />
                </button>
            ))}
        </div>
    );
}

const emptyForm = {
    author: '',
    content: '',
    rating: 5,
    source: 'manual' as Testimonial['source'],
    external_id: '',
    procedure_name: '',
    doctor_name: '',
    is_visible: 1,
    order_index: 0,
    review_date: '',
};

export default function TestimonialsManager() {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<Testimonial | null>(null);
    const [formData, setFormData] = useState({ ...emptyForm });
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const [translatingId, setTranslatingId] = useState<number | null>(null);
    const [filterSource, setFilterSource] = useState<string>('');
    const [showSyncPanel, setShowSyncPanel] = useState(false);
    const [syncJson, setSyncJson] = useState('');
    const [syncing, setSyncing] = useState(false);
    const [syncResult, setSyncResult] = useState<{
        inserted: number;
        skipped: number;
        errors: { external_id?: string; error: string }[];
    } | null>(null);
    const [totalReviewCount, setTotalReviewCount] = useState<string>('');
    const [savingCount, setSavingCount] = useState(false);

    useEffect(() => {
        loadTestimonials();
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const res = await adminApi.getTestimonialSettings();
            if (res.data?.totalReviewCount != null) {
                setTotalReviewCount(String(res.data.totalReviewCount));
            }
        } catch (err) {
            logger.error('Failed to load testimonial settings:', { error: err });
        }
    };

    const handleSaveTotalCount = async () => {
        const num = Number(totalReviewCount);
        if (!Number.isFinite(num) || num < 0) {
            setSaveStatus({ type: 'error', message: 'Podaj poprawną liczbę opinii' });
            return;
        }
        setSavingCount(true);
        try {
            const res = await adminApi.updateTestimonialSettings(Math.round(num));
            if (res.data) {
                setTotalReviewCount(String(res.data.totalReviewCount));
                setSaveStatus({ type: 'success', message: 'Liczba opinii zaktualizowana' });
            }
        } catch {
            setSaveStatus({ type: 'error', message: 'Nie udało się zapisać liczby opinii' });
        } finally {
            setSavingCount(false);
        }
    };

    const loadTestimonials = async () => {
        try {
            const res = await adminApi.getTestimonials(1, 200, true);
            if (res.data) setTestimonials(res.data.testimonials ?? res.data);
        } catch (err) {
            logger.error('Failed to load testimonials:', { error: err });
        } finally {
            setLoading(false);
        }
    };

    const handleNew = () => {
        setEditing(null);
        setFormData({ ...emptyForm });
        setShowForm(true);
    };

    const handleEdit = (t: Testimonial) => {
        setEditing(t);
        setFormData({
            author: t.author,
            content: t.content,
            rating: t.rating,
            source: t.source,
            external_id: t.external_id || '',
            procedure_name: t.procedure_name || '',
            doctor_name: t.doctor_name || '',
            is_visible: t.is_visible,
            order_index: t.order_index,
            review_date: t.review_date ? t.review_date.slice(0, 10) : '',
        });
        setShowForm(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...formData,
                external_id: formData.external_id || undefined,
                procedure_name: formData.procedure_name || undefined,
                doctor_name: formData.doctor_name || undefined,
            };
            if (editing) {
                const res = await adminApi.updateTestimonial(editing.id, payload);
                if (res.data) {
                    setTestimonials((prev) =>
                        prev.map((t) => (t.id === editing.id ? res.data! : t))
                    );
                    setSaveStatus({ type: 'success', message: 'Testimonial updated' });
                }
            } else {
                const res = await adminApi.createTestimonial(payload);
                if (res.data) {
                    setTestimonials((prev) => [res.data!, ...prev]);
                    setSaveStatus({ type: 'success', message: 'Testimonial created' });
                }
            }
            setShowForm(false);
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to save testimonial' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this testimonial? This cannot be undone.')) return;
        try {
            await adminApi.deleteTestimonial(id);
            setTestimonials((prev) => prev.filter((t) => t.id !== id));
            setSaveStatus({ type: 'success', message: 'Testimonial deleted' });
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to delete testimonial' });
        }
    };

    const handleToggleVisibility = async (id: number) => {
        try {
            const res = await adminApi.toggleTestimonialVisibility(id);
            if (res.data) {
                setTestimonials((prev) => prev.map((t) => (t.id === id ? res.data! : t)));
            }
        } catch {
            setSaveStatus({ type: 'error', message: 'Failed to toggle visibility' });
        }
    };

    const handleTranslate = async (id: number) => {
        setTranslatingId(id);
        try {
            const res = await adminApi.translateTestimonial(id);
            if (res.data) {
                setSaveStatus({
                    type: 'success',
                    message: `Translated into EN + DE (${Object.keys(res.data).length} languages)`,
                });
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Translation failed';
            setSaveStatus({ type: 'error', message: msg });
        } finally {
            setTranslatingId(null);
        }
    };

    const handleSync = async () => {
        setSyncing(true);
        setSyncResult(null);
        try {
            const reviews = JSON.parse(syncJson);
            if (!Array.isArray(reviews)) throw new Error('JSON must be an array of reviews');
            const res = await adminApi.syncTestimonials(reviews);
            if (res.data) {
                setSyncResult(res.data);
                await loadTestimonials();
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Sync failed';
            setSaveStatus({ type: 'error', message: msg });
        } finally {
            setSyncing(false);
        }
    };

    const filtered = filterSource
        ? testimonials.filter((t) => t.source === filterSource)
        : testimonials;

    const sourceColor: Record<string, string> = {
        ZnanyLekarz: 'bg-[#EAF1FB] text-[#1D5394]',
        Google: 'bg-red-50 text-red-700',
        manual: 'bg-[#F0F4F8] text-[#5A6A7E]',
        staff: 'bg-[#EAF1FB] text-[#1D5394]',
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {saveStatus && (
                <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm ${
                        saveStatus.type === 'success'
                            ? 'bg-green-50 border border-green-200 text-green-700'
                            : 'bg-red-50 border border-red-200 text-red-700'
                    }`}
                >
                    {saveStatus.type === 'success' ? (
                        <CheckCircle size={16} className="shrink-0" />
                    ) : (
                        <AlertCircle size={16} className="shrink-0" />
                    )}
                    <span>{saveStatus.message}</span>
                    <button
                        onClick={() => setSaveStatus(null)}
                        className="ml-auto p-1 hover:opacity-70"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Opinie Pacjentów</h2>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        {testimonials.length} opinii ·{' '}
                        {testimonials.filter((t) => t.is_visible).length} widocznych
                    </p>
                </div>
                <div className="flex gap-2 flex-wrap items-end">
                    <div className="flex items-end gap-2">
                        <div>
                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                Łączna liczba opinii (widoczna na stronie)
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={totalReviewCount}
                                onChange={(e) => setTotalReviewCount(e.target.value)}
                                placeholder="np. 182"
                                className="w-28 border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                            />
                        </div>
                        <button
                            onClick={handleSaveTotalCount}
                            disabled={savingCount}
                            className="flex items-center gap-1 px-3 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50 text-sm"
                        >
                            {savingCount ? (
                                <RefreshCw size={14} className="animate-spin" />
                            ) : (
                                <Save size={14} />
                            )}
                            Zapisz
                        </button>
                    </div>
                    <button
                        onClick={() => setShowSyncPanel((v) => !v)}
                        className="flex items-center gap-2 px-4 py-2 border border-[#DDE2E8] rounded-lg hover:bg-[#F7F9FB] text-sm text-[#5A6A7E]"
                    >
                        <Upload size={16} />
                        Import ZnanyLekarz
                        {showSyncPanel ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <button
                        onClick={handleNew}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] text-sm"
                    >
                        <Plus size={16} />
                        Dodaj opinię
                    </button>
                </div>
            </div>
            {showSyncPanel && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-4">
                    <div>
                        <h3 className="font-semibold text-blue-900 mb-1">
                            Import opinii z ZnanyLekarz / Google
                        </h3>
                        <p className="text-sm text-[#1D5394]">
                            Wklej tablicę JSON ze zescrapowanymi opiniami. Duplikaty (ten sam{' '}
                            <code className="bg-[#EAF1FB] px-1 rounded">external_id</code> + source)
                            zostaną automatycznie pominięte.
                        </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-blue-200 text-xs text-[#5A6A7E] font-mono">
                        {
                            '[{ "author": "Anna K.", "content": "Świetna klinika...", "rating": 5, "source": "ZnanyLekarz", "external_id": "zl-12345", "procedure_name": "Botoks" }]'
                        }
                    </div>
                    <textarea
                        value={syncJson}
                        onChange={(e) => setSyncJson(e.target.value)}
                        placeholder="Wklej JSON tutaj..."
                        rows={6}
                        className="w-full border border-blue-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    {syncResult && (
                        <div className="flex gap-4 text-sm">
                            <span className="flex items-center gap-1 text-green-700">
                                <CheckCircle size={14} />
                                {syncResult.inserted} dodano
                            </span>
                            <span className="text-[#5A6A7E]">{syncResult.skipped} pominięto</span>
                            {syncResult.errors.length > 0 && (
                                <span className="flex items-center gap-1 text-red-600">
                                    <AlertCircle size={14} />
                                    {syncResult.errors.length} błędów
                                </span>
                            )}
                        </div>
                    )}
                    <button
                        onClick={handleSync}
                        disabled={syncing || !syncJson.trim()}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50 text-sm"
                    >
                        {syncing ? (
                            <RefreshCw size={14} className="animate-spin" />
                        ) : (
                            <Upload size={14} />
                        )}
                        {syncing ? 'Importowanie...' : 'Importuj'}
                    </button>
                </div>
            )}

            {/* Filter */}
            <div className="flex gap-2 flex-wrap">
                <button
                    onClick={() => setFilterSource('')}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                        filterSource === ''
                            ? 'bg-[#1D5394] text-white border-[#1D5394]'
                            : 'border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                    }`}
                >
                    Wszystkie ({testimonials.length})
                </button>
                {SOURCES.map((src) => {
                    const count = testimonials.filter((t) => t.source === src).length;
                    if (count === 0) return null;
                    return (
                        <button
                            key={src}
                            onClick={() => setFilterSource(src)}
                            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                                filterSource === src
                                    ? 'bg-[#1D5394] text-white border-[#1D5394]'
                                    : 'border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                            }`}
                        >
                            {src} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Testimonials List */}
            {filtered.length === 0 ? (
                <div className="text-center py-16 text-[#8FA0B4]">
                    <Star size={40} className="mx-auto mb-3 opacity-30" />
                    <p>Brak opinii. Dodaj pierwszą lub zaimportuj z ZnanyLekarz.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map((t) => (
                        <div
                            key={t.id}
                            className={`bg-white rounded-xl border p-5 transition-all ${
                                t.is_visible
                                    ? 'border-[#DDE2E8]'
                                    : 'border-dashed border-[#DDE2E8] opacity-60'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3 flex-wrap mb-2">
                                        <span className="font-semibold text-[#1A2332]">
                                            {t.author}
                                        </span>
                                        <StarRating value={t.rating} readonly />
                                        <span
                                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                                sourceColor[t.source] ||
                                                'bg-[#F0F4F8] text-[#5A6A7E]'
                                            }`}
                                        >
                                            {t.source}
                                        </span>
                                        {t.procedure_name && (
                                            <span className="text-xs text-[#5A6A7E] bg-[#F7F9FB] px-2 py-0.5 rounded-full border">
                                                {t.procedure_name}
                                            </span>
                                        )}
                                        {t.doctor_name && (
                                            <span className="text-xs text-[#1D5394] bg-[#EAF1FB] px-2 py-0.5 rounded-full border border-blue-200">
                                                {t.doctor_name}
                                            </span>
                                        )}
                                        {!t.is_visible && (
                                            <span className="text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                                                Ukryta
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[#5A6A7E] text-sm leading-relaxed line-clamp-3">
                                        {t.content}
                                    </p>
                                    <p className="text-xs text-[#8FA0B4] mt-1 flex gap-3">
                                        {t.review_date && (
                                            <span>
                                                📅{' '}
                                                {new Date(t.review_date).toLocaleDateString(
                                                    'pl-PL',
                                                    {
                                                        day: 'numeric',
                                                        month: 'long',
                                                        year: 'numeric',
                                                    }
                                                )}
                                            </span>
                                        )}
                                        {t.external_id && <span>ID: {t.external_id}</span>}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        onClick={() => handleTranslate(t.id)}
                                        disabled={translatingId === t.id}
                                        title="Auto-tłumacz (EN + DE)"
                                        className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {translatingId === t.id ? (
                                            <RefreshCw size={16} className="animate-spin" />
                                        ) : (
                                            <Languages size={16} />
                                        )}
                                    </button>
                                    <button
                                        onClick={() => handleToggleVisibility(t.id)}
                                        title={t.is_visible ? 'Ukryj' : 'Pokaż'}
                                        className="p-2 text-[#8FA0B4] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                    >
                                        {t.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                                    </button>
                                    <button
                                        onClick={() => handleEdit(t)}
                                        className="p-2 text-[#8FA0B4] hover:bg-[#F0F4F8] rounded-lg transition-colors"
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(t.id)}
                                        className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add / Edit Form Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-6 border-b">
                            <h3 className="text-lg font-semibold text-[#1A2332]">
                                {editing ? 'Edytuj opinię' : 'Dodaj nową opinię'}
                            </h3>
                            <button
                                onClick={() => setShowForm(false)}
                                className="p-2 hover:bg-[#F0F4F8] rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Autor *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.author}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, author: e.target.value }))
                                    }
                                    placeholder="np. Anna K."
                                    className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Treść opinii *
                                </label>
                                <textarea
                                    required
                                    value={formData.content}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, content: e.target.value }))
                                    }
                                    rows={10}
                                    placeholder="Treść opinii pacjenta..."
                                    className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394] resize-y"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                    Ocena
                                </label>
                                <StarRating
                                    value={formData.rating}
                                    onChange={(v) => setFormData((p) => ({ ...p, rating: v }))}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Źródło
                                    </label>
                                    <select
                                        value={formData.source}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                source: e.target.value as Testimonial['source'],
                                            }))
                                        }
                                        className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                    >
                                        {SOURCES.map((s) => (
                                            <option key={s} value={s}>
                                                {s}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Kolejność
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={formData.order_index}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                order_index: parseInt(e.target.value) || 0,
                                            }))
                                        }
                                        className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Zabieg (opcjonalnie)
                                </label>
                                <input
                                    type="text"
                                    value={formData.procedure_name}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            procedure_name: e.target.value,
                                        }))
                                    }
                                    placeholder="np. Botoks, Lifting twarzy..."
                                    className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                    Lekarz (opcjonalnie)
                                </label>
                                <input
                                    type="text"
                                    value={formData.doctor_name}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            doctor_name: e.target.value,
                                        }))
                                    }
                                    placeholder="np. dr Anna Kowalska"
                                    className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        Data opinii
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.review_date}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                review_date: e.target.value,
                                            }))
                                        }
                                        className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                        External ID (opcjonalnie)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.external_id}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                external_id: e.target.value,
                                            }))
                                        }
                                        placeholder="np. zl-12345"
                                        className="w-full border border-[#DDE2E8] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="is_visible"
                                    checked={!!formData.is_visible}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            is_visible: e.target.checked ? 1 : 0,
                                        }))
                                    }
                                    className="w-4 h-4 text-[#1D5394] rounded"
                                />
                                <label
                                    htmlFor="is_visible"
                                    className="text-sm font-medium text-[#5A6A7E]"
                                >
                                    Widoczna na stronie
                                </label>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="flex-1 px-4 py-2 border border-[#DDE2E8] rounded-lg text-sm text-[#5A6A7E] hover:bg-[#F7F9FB]"
                                >
                                    Anuluj
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] disabled:opacity-50 text-sm"
                                >
                                    {saving ? (
                                        <RefreshCw size={14} className="animate-spin" />
                                    ) : (
                                        <Save size={14} />
                                    )}
                                    {saving ? 'Zapisywanie...' : 'Zapisz'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
