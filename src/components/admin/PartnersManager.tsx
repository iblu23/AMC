'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    Trash,
    Upload,
    X,
    Globe,
    CheckSquare,
    Square,
    Eye,
    EyeOff,
    GripVertical,
    AlertTriangle,
} from 'lucide-react';
import { adminApi } from '@/services/adminApi';
import type { Partner } from '@/services/adminApi/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FormState {
    name: string;
    logo_url: string;
    logo_alt: string;
    website_url: string;
    is_active: boolean;
    order_index: number;
}

const EMPTY_FORM: FormState = {
    name: '',
    logo_url: '',
    logo_alt: '',
    website_url: '',
    is_active: true,
    order_index: 0,
};

// ─── Logo Upload ──────────────────────────────────────────────────────────────

interface LogoUploadProps {
    currentUrl: string;
    onUploaded: (url: string, alt: string) => void;
    partnerName: string;
}

function LogoUpload({ currentUrl, onUploaded, partnerName }: LogoUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFile = async (file: File) => {
        if (!file.type.startsWith('image/')) {
            setUploadError('Please select an image file.');
            return;
        }
        if (file.size > 4 * 1024 * 1024) {
            setUploadError('Image must be under 4 MB.');
            return;
        }

        setUploading(true);
        setUploadError(null);

        try {
            const token = adminApi.getToken();
            const formData = new FormData();
            formData.append('image', file);
            formData.append('category', 'partners');
            formData.append('alt_text', partnerName || file.name.replace(/\.[^.]+$/, ''));

            const response = await fetch('/api/images/upload', {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });

            if (!response.ok) {
                const errorBody = (await response.json().catch(() => ({}))) as {
                    message?: string;
                };
                throw new Error(errorBody.message || `Upload failed (${response.status})`);
            }

            const json = (await response.json()) as {
                success?: boolean;
                data?: { url?: string; webp_url?: string; alt_text?: string };
                url?: string;
                webp_url?: string;
                alt_text?: string;
                message?: string;
            };
            const payload = json.data ?? json;
            const uploadedUrl = payload.url ?? payload.webp_url ?? '';
            if (!uploadedUrl) throw new Error('Server returned no URL');
            const data = payload;

            onUploaded(uploadedUrl, data.alt_text ?? partnerName);
        } catch (err) {
            setUploadError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                {currentUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={currentUrl}
                        alt="Logo preview"
                        className="h-12 w-auto max-w-[120px] object-contain rounded border border-[#E2E6EA] bg-white p-1"
                    />
                )}
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 px-3 py-2 text-sm border border-[#CDD3DA] rounded-lg hover:bg-[#F0F4F8] text-[#5A6A7E] transition-colors disabled:opacity-50"
                >
                    <Upload size={14} />
                    {uploading ? 'Uploading…' : 'Upload Logo'}
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleFile(file);
                        e.target.value = '';
                    }}
                />
            </div>
            {uploadError && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertTriangle size={12} />
                    {uploadError}
                </p>
            )}
        </div>
    );
}

// ─── Partner Form Modal ───────────────────────────────────────────────────────

interface PartnerFormModalProps {
    initial?: Partner | null;
    onSave: (data: FormState) => Promise<void>;
    onClose: () => void;
    saving: boolean;
}

function PartnerFormModal({ initial, onSave, onClose, saving }: PartnerFormModalProps) {
    const [form, setForm] = useState<FormState>(() =>
        initial
            ? {
                  name: initial.name,
                  logo_url: initial.logo_url,
                  logo_alt: initial.logo_alt ?? '',
                  website_url: initial.website_url ?? '',
                  is_active: initial.is_active === 1,
                  order_index: initial.order_index,
              }
            : EMPTY_FORM
    );
    const [validationError, setValidationError] = useState<string | null>(null);

    const set = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) {
            setValidationError('Partner name is required.');
            return;
        }
        if (!form.logo_url.trim()) {
            setValidationError('Logo URL is required. Please upload or paste a URL.');
            return;
        }
        setValidationError(null);
        await onSave(form);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2332]/50 p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="partner-modal-title"
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E6EA]">
                    <h2 id="partner-modal-title" className="text-lg font-semibold text-[#1A2332]">
                        {initial ? 'Edit Partner' : 'Add New Partner'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93] transition-colors"
                        aria-label="Close modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
                    {validationError && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                            <AlertTriangle size={14} />
                            {validationError}
                        </div>
                    )}

                    {/* Name */}
                    <div>
                        <label
                            htmlFor="partner-name"
                            className="block text-sm font-medium text-[#374151] mb-1"
                        >
                            Partner Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="partner-name"
                            type="text"
                            value={form.name}
                            onChange={(e) => set({ name: e.target.value })}
                            placeholder="e.g. EACS"
                            className="w-full px-3 py-2 border border-[#CDD3DA] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                            required
                        />
                    </div>

                    {/* Logo Upload */}
                    <div>
                        <label className="block text-sm font-medium text-[#374151] mb-1">
                            Logo <span className="text-red-500">*</span>
                        </label>
                        <LogoUpload
                            currentUrl={form.logo_url}
                            partnerName={form.name}
                            onUploaded={(url, alt) =>
                                set({ logo_url: url, logo_alt: form.logo_alt || alt })
                            }
                        />
                        <input
                            type="text"
                            value={form.logo_url}
                            onChange={(e) => set({ logo_url: e.target.value })}
                            placeholder="/partners/logo.png or https://..."
                            className="mt-2 w-full px-3 py-2 border border-[#CDD3DA] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                        />
                        <p className="mt-1 text-xs text-[#8FA0B4]">
                            Upload a file or paste a URL directly.
                        </p>
                    </div>

                    {/* Alt text */}
                    <div>
                        <label
                            htmlFor="partner-alt"
                            className="block text-sm font-medium text-[#374151] mb-1"
                        >
                            Logo Alt Text
                        </label>
                        <input
                            id="partner-alt"
                            type="text"
                            value={form.logo_alt}
                            onChange={(e) => set({ logo_alt: e.target.value })}
                            placeholder="Descriptive text for screen readers"
                            className="w-full px-3 py-2 border border-[#CDD3DA] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                        />
                    </div>

                    {/* Website URL */}
                    <div>
                        <label
                            htmlFor="partner-website"
                            className="block text-sm font-medium text-[#374151] mb-1"
                        >
                            Website URL
                        </label>
                        <input
                            id="partner-website"
                            type="url"
                            value={form.website_url}
                            onChange={(e) => set({ website_url: e.target.value })}
                            placeholder="https://partner.org"
                            className="w-full px-3 py-2 border border-[#CDD3DA] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                        />
                    </div>

                    {/* Order + Active row */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="partner-order"
                                className="block text-sm font-medium text-[#374151] mb-1"
                            >
                                Display Order
                            </label>
                            <input
                                id="partner-order"
                                type="number"
                                value={form.order_index}
                                onChange={(e) => set({ order_index: Number(e.target.value) || 0 })}
                                min={0}
                                className="w-full px-3 py-2 border border-[#CDD3DA] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                            />
                        </div>
                        <div className="flex items-end">
                            <label className="flex items-center gap-2 cursor-pointer pb-2">
                                <div
                                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${form.is_active ? 'bg-[#1D5394]' : 'bg-[#CBD5E1]'}`}
                                    onClick={() => set({ is_active: !form.is_active })}
                                    role="switch"
                                    aria-checked={form.is_active}
                                    tabIndex={0}
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && set({ is_active: !form.is_active })
                                    }
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.is_active ? 'translate-x-4' : 'translate-x-1'}`}
                                    />
                                </div>
                                <span className="text-sm font-medium text-[#374151]">
                                    {form.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2E6EA]">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm border border-[#CDD3DA] rounded-lg hover:bg-[#F0F4F8] text-[#5A6A7E] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2 text-sm bg-[#1D5394] text-white rounded-lg hover:bg-[#174578] transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {saving && (
                                <span className="inline-block h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            )}
                            {initial ? 'Save Changes' : 'Add Partner'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

interface ConfirmDialogProps {
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

function ConfirmDialog({
    title,
    message,
    confirmLabel = 'Confirm',
    destructive = true,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2332]/50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
                <h3 className="text-base font-semibold text-[#1A2332] mb-2">{title}</h3>
                <p className="text-sm text-[#5A6A7E] mb-6">{message}</p>
                <div className="flex justify-end gap-3">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 text-sm border border-[#CDD3DA] rounded-lg hover:bg-[#F0F4F8] text-[#5A6A7E] transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`px-5 py-2 text-sm text-white rounded-lg transition-colors ${destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1D5394] hover:bg-[#174578]'}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Main Manager ─────────────────────────────────────────────────────────────

export default function PartnersManager() {
    const [partners, setPartners] = useState<Partner[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Modal state
    const [showForm, setShowForm] = useState(false);
    const [editingPartner, setEditingPartner] = useState<Partner | null>(null);

    // Selection for bulk ops
    const [selected, setSelected] = useState<Set<number>>(new Set());

    // Confirm dialog
    const [confirm, setConfirm] = useState<{
        title: string;
        message: string;
        confirmLabel?: string;
        onConfirm: () => void;
    } | null>(null);

    // ─── Load ─────────────────────────────────────────────────────────────────

    const fetchPartners = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await adminApi.getPartners(true);
            if (res.success && res.data) {
                setPartners(res.data.partners);
            } else {
                setError('Failed to load partners.');
            }
        } catch {
            setError('Network error loading partners.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchPartners();
    }, [fetchPartners]);

    // ─── CRUD ─────────────────────────────────────────────────────────────────

    const handleSave = async (formData: FormState) => {
        setSaving(true);
        try {
            const payload = {
                name: formData.name,
                logo_url: formData.logo_url,
                logo_alt: formData.logo_alt || null,
                website_url: formData.website_url || null,
                is_active: formData.is_active ? 1 : 0,
                order_index: formData.order_index,
            };

            if (editingPartner) {
                const res = await adminApi.updatePartner(editingPartner.id, payload);
                if (!res.success || !res.data) {
                    alert(res.error ?? res.message ?? 'Failed to save partner.');
                    return;
                }
                setPartners((prev) =>
                    prev.map((p) => (p.id === editingPartner.id ? res.data! : p))
                );
            } else {
                const res = await adminApi.createPartner(payload);
                if (!res.success || !res.data) {
                    alert(res.error ?? res.message ?? 'Failed to create partner.');
                    return;
                }
                setPartners((prev) => [...prev, res.data!]);
            }

            setShowForm(false);
            setEditingPartner(null);
        } catch {
            alert('Failed to save partner. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const openAdd = () => {
        setEditingPartner(null);
        setShowForm(true);
    };

    const openEdit = (partner: Partner) => {
        setEditingPartner(partner);
        setShowForm(true);
    };

    const handleDeleteOne = (partner: Partner) => {
        setConfirm({
            title: 'Delete Partner',
            message: `Are you sure you want to delete "${partner.name}"? This cannot be undone.`,
            confirmLabel: 'Delete',
            onConfirm: async () => {
                setConfirm(null);
                try {
                    await adminApi.deletePartner(partner.id);
                    setPartners((prev) => prev.filter((p) => p.id !== partner.id));
                    setSelected((prev) => {
                        const next = new Set(prev);
                        next.delete(partner.id);
                        return next;
                    });
                } catch {
                    alert('Failed to delete partner.');
                }
            },
        });
    };

    const handleBulkDelete = () => {
        const ids = Array.from(selected);
        if (ids.length === 0) return;
        setConfirm({
            title: 'Bulk Delete Partners',
            message: `Delete ${ids.length} selected partner${ids.length > 1 ? 's' : ''}? This cannot be undone.`,
            confirmLabel: `Delete ${ids.length}`,
            onConfirm: async () => {
                setConfirm(null);
                try {
                    await adminApi.bulkDeletePartners(ids);
                    setPartners((prev) => prev.filter((p) => !selected.has(p.id)));
                    setSelected(new Set());
                } catch {
                    alert('Bulk delete failed. Please try again.');
                }
            },
        });
    };

    const handleDeleteAll = () => {
        setConfirm({
            title: 'Delete All Partners',
            message:
                'This will permanently delete ALL partners from the homepage. The page will show no partner logos until new ones are added. Are you absolutely sure?',
            confirmLabel: 'Delete All',
            onConfirm: async () => {
                setConfirm(null);
                try {
                    await adminApi.deleteAllPartners();
                    setPartners([]);
                    setSelected(new Set());
                } catch {
                    alert('Failed to delete all partners.');
                }
            },
        });
    };

    const handleToggleActive = async (partner: Partner) => {
        try {
            const res = await adminApi.updatePartner(partner.id, {
                is_active: partner.is_active === 1 ? 0 : 1,
            });
            if (res.success && res.data) {
                setPartners((prev) => prev.map((p) => (p.id === partner.id ? res.data! : p)));
            }
        } catch {
            alert('Failed to update partner status.');
        }
    };

    // ─── Selection ────────────────────────────────────────────────────────────

    const allSelected = partners.length > 0 && selected.size === partners.length;
    const someSelected = selected.size > 0 && !allSelected;

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelected(new Set());
        } else {
            setSelected(new Set(partners.map((p) => p.id)));
        }
    };

    const toggleSelect = (id: number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // ─── Render ───────────────────────────────────────────────────────────────

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#1A2332]">Partners Manager</h1>
                    <p className="text-sm text-[#5A6A7E] mt-0.5">
                        Manage the partner logos displayed on the homepage.
                    </p>
                </div>
                <button
                    onClick={openAdd}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white text-sm rounded-lg hover:bg-[#174578] transition-colors"
                >
                    <Plus size={16} />
                    Add Partner
                </button>
            </div>

            {/* Bulk action bar */}
            {selected.size > 0 && (
                <div className="flex items-center gap-3 px-4 py-3 bg-[#EBF2FB] border border-[#B8D0EC] rounded-xl">
                    <span className="text-sm font-medium text-[#1D5394]">
                        {selected.size} selected
                    </span>
                    <button
                        onClick={handleBulkDelete}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 transition-colors"
                    >
                        <Trash2 size={13} />
                        Delete Selected
                    </button>
                    <button
                        onClick={() => setSelected(new Set())}
                        className="text-xs text-[#5A6A7E] hover:text-[#1A2332] transition-colors ml-auto"
                    >
                        Clear selection
                    </button>
                </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-2xl border border-[#E2E6EA] overflow-hidden">
                {/* Table header */}
                <div className="flex items-center gap-4 px-5 py-3 border-b border-[#E2E6EA] bg-[#F8FAFC]">
                    <button
                        onClick={toggleSelectAll}
                        className="flex-shrink-0 text-[#8FA0B4] hover:text-[#1D5394] transition-colors"
                        aria-label={allSelected ? 'Deselect all' : 'Select all'}
                    >
                        {allSelected ? (
                            <CheckSquare size={16} className="text-[#1D5394]" />
                        ) : someSelected ? (
                            <CheckSquare size={16} className="text-[#1D5394]/50" />
                        ) : (
                            <Square size={16} />
                        )}
                    </button>
                    <span className="flex-1 text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide">
                        Partner
                    </span>
                    <span className="hidden md:block w-24 text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide text-center">
                        Order
                    </span>
                    <span className="hidden sm:block w-20 text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide text-center">
                        Status
                    </span>
                    <span className="w-24 text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide text-right">
                        Actions
                    </span>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="py-12 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div className="py-8 px-5 text-center">
                        <p className="text-sm text-red-600 mb-3">{error}</p>
                        <button
                            onClick={() => void fetchPartners()}
                            className="text-sm text-[#1D5394] underline"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Empty */}
                {!loading && !error && partners.length === 0 && (
                    <div className="py-16 flex flex-col items-center gap-3">
                        <GripVertical size={36} className="text-[#CBD5E1]" />
                        <p className="text-sm text-[#8FA0B4]">No partners yet.</p>
                        <button onClick={openAdd} className="text-sm text-[#1D5394] underline">
                            Add the first partner
                        </button>
                    </div>
                )}

                {/* Partner rows */}
                {!loading &&
                    !error &&
                    partners.map((partner) => (
                        <div
                            key={partner.id}
                            className={`flex items-center gap-4 px-5 py-4 border-b border-[#F0F4F8] last:border-b-0 hover:bg-[#FAFBFC] transition-colors ${selected.has(partner.id) ? 'bg-[#EBF2FB]/40' : ''}`}
                        >
                            {/* Checkbox */}
                            <button
                                onClick={() => toggleSelect(partner.id)}
                                className="flex-shrink-0 text-[#8FA0B4] hover:text-[#1D5394] transition-colors"
                                aria-label={`Select ${partner.name}`}
                            >
                                {selected.has(partner.id) ? (
                                    <CheckSquare size={16} className="text-[#1D5394]" />
                                ) : (
                                    <Square size={16} />
                                )}
                            </button>

                            {/* Logo + Name */}
                            <div className="flex-1 flex items-center gap-3 min-w-0">
                                {partner.logo_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={partner.logo_url}
                                        alt={partner.logo_alt ?? partner.name}
                                        className="h-8 w-auto max-w-[80px] object-contain rounded bg-white border border-[#E2E6EA] p-0.5 flex-shrink-0"
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="h-8 w-12 rounded bg-[#F0F4F8] flex-shrink-0" />
                                )}
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-[#1A2332] truncate">
                                        {partner.name}
                                    </p>
                                    {partner.website_url && (
                                        <a
                                            href={partner.website_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-[#8FA0B4] hover:text-[#1D5394] flex items-center gap-1 truncate"
                                        >
                                            <Globe size={10} />
                                            {partner.website_url.replace(/^https?:\/\//, '')}
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Order */}
                            <span className="hidden md:block w-24 text-sm text-[#8FA0B4] text-center">
                                {partner.order_index}
                            </span>

                            {/* Active toggle */}
                            <div className="hidden sm:flex w-20 justify-center">
                                <button
                                    onClick={() => void handleToggleActive(partner)}
                                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full transition-colors ${partner.is_active === 1 ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-[#F0F4F8] text-[#8FA0B4] hover:bg-[#E2E6EA]'}`}
                                    title={
                                        partner.is_active === 1
                                            ? 'Click to deactivate'
                                            : 'Click to activate'
                                    }
                                >
                                    {partner.is_active === 1 ? (
                                        <>
                                            <Eye size={11} /> Active
                                        </>
                                    ) : (
                                        <>
                                            <EyeOff size={11} /> Inactive
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* Actions */}
                            <div className="w-24 flex items-center justify-end gap-1">
                                <button
                                    onClick={() => openEdit(partner)}
                                    className="p-1.5 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93] transition-colors"
                                    title="Edit partner"
                                    aria-label={`Edit ${partner.name}`}
                                >
                                    <Pencil size={14} />
                                </button>
                                <button
                                    onClick={() => handleDeleteOne(partner)}
                                    className="p-1.5 rounded-lg hover:bg-red-50 text-[#6B7C93] hover:text-red-600 transition-colors"
                                    title="Delete partner"
                                    aria-label={`Delete ${partner.name}`}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))}

                {/* Footer with Delete All */}
                {!loading && !error && partners.length > 0 && (
                    <div className="px-5 py-3 border-t border-[#E2E6EA] bg-[#F8FAFC] flex items-center justify-between">
                        <span className="text-xs text-[#8FA0B4]">
                            {partners.length} partner{partners.length !== 1 ? 's' : ''} total
                        </span>
                        <button
                            onClick={handleDeleteAll}
                            className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 transition-colors"
                        >
                            <Trash size={13} />
                            Delete All
                        </button>
                    </div>
                )}
            </div>

            {/* Form modal */}
            {showForm && (
                <PartnerFormModal
                    initial={editingPartner}
                    onSave={handleSave}
                    onClose={() => {
                        setShowForm(false);
                        setEditingPartner(null);
                    }}
                    saving={saving}
                />
            )}

            {/* Confirm dialog */}
            {confirm && (
                <ConfirmDialog
                    title={confirm.title}
                    message={confirm.message}
                    confirmLabel={confirm.confirmLabel}
                    onConfirm={() => void confirm.onConfirm()}
                    onCancel={() => setConfirm(null)}
                />
            )}
        </div>
    );
}
