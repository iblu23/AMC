import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
    adminApi,
    type ProcedureMediaAsset,
    type ProcedureMediaQuotaOverview,
} from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import { AlertTriangle, Film, Image as ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';

type Props = {
    procedureId: number;
};

type UploadMode = 'direct' | 'resumable';

const CHUNK_SIZE_BYTES = 5 * 1024 * 1024;

function formatBytes(value: number): string {
    if (!Number.isFinite(value) || value <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = value;
    let idx = 0;
    while (size >= 1024 && idx < units.length - 1) {
        size /= 1024;
        idx += 1;
    }
    return `${size.toFixed(size >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function inferUploadMode(file: File): UploadMode {
    if (file.size > 50 * 1024 * 1024 || file.type.startsWith('video/')) {
        return 'resumable';
    }

    return 'direct';
}

export default function ProcedureMediaManager({ procedureId }: Props) {
    const [assets, setAssets] = useState<ProcedureMediaAsset[]>([]);
    const [quota, setQuota] = useState<ProcedureMediaQuotaOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
    const [search, setSearch] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadLabel, setUploadLabel] = useState<string | null>(null);
    const [savingQuota, setSavingQuota] = useState(false);
    const [quotaForm, setQuotaForm] = useState({
        maxAssets: '',
        maxBytes: '',
        maxFileSizeBytes: '',
        uploadsPerMinute: '30',
    });

    const loadAssets = useCallback(async () => {
        setLoading(true);
        try {
            const [mediaRes, quotaRes] = await Promise.all([
                adminApi.listProcedureMedia(procedureId),
                adminApi.getMediaQuotaPolicy('organization', 'default'),
            ]);

            setAssets(mediaRes.data ?? []);
            if (quotaRes.data) {
                setQuota(quotaRes.data);
                setQuotaForm({
                    maxAssets:
                        quotaRes.data.policy.maxAssets == null
                            ? ''
                            : String(quotaRes.data.policy.maxAssets),
                    maxBytes:
                        quotaRes.data.policy.maxBytes == null
                            ? ''
                            : String(quotaRes.data.policy.maxBytes),
                    maxFileSizeBytes:
                        quotaRes.data.policy.maxFileSizeBytes == null
                            ? ''
                            : String(quotaRes.data.policy.maxFileSizeBytes),
                    uploadsPerMinute: String(quotaRes.data.policy.uploadsPerMinute ?? 30),
                });
            }
        } catch (error) {
            logger.error('Failed to load procedure media manager state', { error });
        } finally {
            setLoading(false);
        }
    }, [procedureId]);

    useEffect(() => {
        loadAssets();
    }, [loadAssets]);

    const filteredAssets = useMemo(() => {
        return assets.filter((asset) => {
            if (filter !== 'all' && asset.mediaType !== filter) return false;
            if (!search.trim()) return true;

            const candidate =
                `${asset.originalName ?? ''} ${asset.filename} ${asset.mimeType}`.toLowerCase();
            return candidate.includes(search.trim().toLowerCase());
        });
    }, [assets, filter, search]);

    const uploadResumable = useCallback(
        async (file: File) => {
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
            const initRes = await adminApi.initiateProcedureMediaUpload(procedureId, {
                mimeType: file.type,
                originalName: file.name,
                totalBytes: file.size,
                totalChunks,
                chunkSizeBytes: CHUNK_SIZE_BYTES,
            });

            const uploadId = initRes.data?.uploadId;
            if (!uploadId) {
                throw new Error('Upload session could not be initialized');
            }

            for (let idx = 0; idx < totalChunks; idx += 1) {
                const start = idx * CHUNK_SIZE_BYTES;
                const end = Math.min(start + CHUNK_SIZE_BYTES, file.size);
                const chunk = file.slice(start, end);
                await adminApi.uploadProcedureMediaChunk(procedureId, uploadId, idx, chunk);
                setUploadProgress(Math.round(((idx + 1) / totalChunks) * 100));
            }

            await adminApi.completeProcedureMediaUpload(procedureId, uploadId);
        },
        [procedureId]
    );

    const uploadDirect = useCallback(
        async (files: File[]) => {
            await adminApi.uploadProcedureMedia(procedureId, files, (progress) => {
                setUploadProgress(progress);
            });
        },
        [procedureId]
    );

    const uploadFiles = useCallback(
        async (files: File[]) => {
            if (files.length === 0) return;

            setUploadLabel(files.length === 1 ? files[0].name : `${files.length} files`);
            setUploadProgress(0);

            try {
                const directFiles: File[] = [];
                for (const file of files) {
                    if (inferUploadMode(file) === 'resumable') {
                        await uploadResumable(file);
                    } else {
                        directFiles.push(file);
                    }
                }

                if (directFiles.length > 0) {
                    await uploadDirect(directFiles);
                }

                await loadAssets();
            } catch (error) {
                logger.error('Media upload failed', { error });
                alert(error instanceof Error ? error.message : 'Upload failed');
            } finally {
                setUploadLabel(null);
                setUploadProgress(0);
            }
        },
        [loadAssets, uploadDirect, uploadResumable]
    );

    const handleDelete = useCallback(
        async (mediaId: number) => {
            try {
                await adminApi.deleteProcedureMedia(procedureId, mediaId);
                await loadAssets();
            } catch (error) {
                logger.error('Failed to delete procedure media', { error });
                alert('Nie udało się usunąć pliku');
            }
        },
        [loadAssets, procedureId]
    );

    const handleReplace = useCallback(
        async (mediaId: number, file: File) => {
            try {
                await adminApi.replaceProcedureMedia(procedureId, mediaId, file);
                await loadAssets();
            } catch (error) {
                logger.error('Failed to replace media', { error });
                alert('Nie udało się podmienić pliku');
            }
        },
        [loadAssets, procedureId]
    );

    const saveQuota = useCallback(async () => {
        setSavingQuota(true);
        try {
            const parseNullable = (value: string) => {
                const trimmed = value.trim();
                if (!trimmed) return null;
                const parsed = Number.parseInt(trimmed, 10);
                return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
            };

            await adminApi.updateMediaQuotaPolicy({
                scopeType: 'organization',
                scopeId: 'default',
                maxAssets: parseNullable(quotaForm.maxAssets),
                maxBytes: parseNullable(quotaForm.maxBytes),
                maxFileSizeBytes: parseNullable(quotaForm.maxFileSizeBytes),
                uploadsPerMinute: Number.parseInt(quotaForm.uploadsPerMinute, 10) || 30,
                allowedMimeTypes: quota?.policy.allowedMimeTypes ?? [
                    'image/jpeg',
                    'image/png',
                    'image/webp',
                    'image/avif',
                    'video/mp4',
                    'video/webm',
                    'video/quicktime',
                ],
            });
            await loadAssets();
        } catch (error) {
            logger.error('Failed to update media quota', { error });
            alert('Nie udało się zapisać limitów');
        } finally {
            setSavingQuota(false);
        }
    }, [loadAssets, quota, quotaForm]);

    if (loading) {
        return <div className="py-10 text-center text-sm text-[#5A6A7E]">Ładowanie mediów...</div>;
    }

    return (
        <div className="space-y-4">
            <section className="rounded-xl border border-[#DDE2E8] bg-[#F9FBFD] p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-[#1A2332]">Upload i limity</h4>
                    <button
                        type="button"
                        onClick={loadAssets}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#DDE2E8] bg-white px-3 py-1.5 text-xs text-[#5A6A7E] hover:bg-[#F4F7FA]"
                    >
                        <RefreshCw size={14} /> Odśwież
                    </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="text-xs text-[#5A6A7E]">
                        Limit plików (puste = bez limitu)
                        <input
                            aria-label="Maksymalna liczba plików"
                            value={quotaForm.maxAssets}
                            onChange={(event) =>
                                setQuotaForm((prev) => ({ ...prev, maxAssets: event.target.value }))
                            }
                            className="mt-1 w-full rounded-lg border border-[#DDE2E8] px-3 py-2"
                        />
                    </label>
                    <label className="text-xs text-[#5A6A7E]">
                        Limit bajtów (puste = bez limitu)
                        <input
                            aria-label="Maksymalny rozmiar całkowity"
                            value={quotaForm.maxBytes}
                            onChange={(event) =>
                                setQuotaForm((prev) => ({ ...prev, maxBytes: event.target.value }))
                            }
                            className="mt-1 w-full rounded-lg border border-[#DDE2E8] px-3 py-2"
                        />
                    </label>
                    <label className="text-xs text-[#5A6A7E]">
                        Max rozmiar pliku (bajty)
                        <input
                            aria-label="Maksymalny rozmiar pliku"
                            value={quotaForm.maxFileSizeBytes}
                            onChange={(event) =>
                                setQuotaForm((prev) => ({
                                    ...prev,
                                    maxFileSizeBytes: event.target.value,
                                }))
                            }
                            className="mt-1 w-full rounded-lg border border-[#DDE2E8] px-3 py-2"
                        />
                    </label>
                    <label className="text-xs text-[#5A6A7E]">
                        Uploady/min
                        <input
                            aria-label="Limit uploadów na minutę"
                            value={quotaForm.uploadsPerMinute}
                            onChange={(event) =>
                                setQuotaForm((prev) => ({
                                    ...prev,
                                    uploadsPerMinute: event.target.value,
                                }))
                            }
                            className="mt-1 w-full rounded-lg border border-[#DDE2E8] px-3 py-2"
                        />
                    </label>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-[#5A6A7E]" aria-live="polite">
                        Zużycie: {formatBytes(quota?.usage.totalBytes ?? 0)} /{' '}
                        {quota?.policy.maxBytes == null
                            ? 'bez limitu'
                            : formatBytes(quota.policy.maxBytes)}
                    </p>
                    <button
                        type="button"
                        onClick={saveQuota}
                        disabled={savingQuota}
                        className="rounded-lg bg-[#1D5394] px-3 py-2 text-xs font-medium text-white hover:bg-[#174680] disabled:opacity-60"
                    >
                        {savingQuota ? 'Zapisywanie...' : 'Zapisz limity'}
                    </button>
                </div>
            </section>

            <section
                className={`rounded-xl border-2 border-dashed p-4 transition-colors ${dragActive ? 'border-[#1D5394] bg-[#EDF4FF]' : 'border-[#DDE2E8] bg-white'}`}
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setDragActive(false);
                    const files = Array.from(event.dataTransfer.files);
                    void uploadFiles(files);
                }}
            >
                <div className="flex flex-col items-center justify-center gap-2 py-4 text-center">
                    <Upload size={20} className="text-[#1D5394]" />
                    <p className="text-sm font-medium text-[#1A2332]">
                        Przeciągnij i upuść obraz lub wideo
                    </p>
                    <p className="text-xs text-[#5A6A7E]">
                        Multi-select + chunked uploads dla dużych plików, z paskiem postępu.
                    </p>
                    <label className="rounded-lg border border-[#DDE2E8] px-3 py-2 text-xs text-[#5A6A7E] hover:bg-[#F4F7FA]">
                        Wybierz pliki
                        <input
                            type="file"
                            accept="image/*,video/*"
                            multiple
                            className="hidden"
                            onChange={(event) => {
                                const files = Array.from(event.target.files ?? []);
                                void uploadFiles(files);
                                event.currentTarget.value = '';
                            }}
                        />
                    </label>
                    {uploadLabel && (
                        <p className="text-xs text-[#5A6A7E]" aria-live="polite">
                            {uploadLabel}: {uploadProgress}%
                        </p>
                    )}
                </div>
            </section>

            <section className="rounded-xl border border-[#DDE2E8] bg-white p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filtruj po nazwie lub MIME"
                        className="flex-1 rounded-lg border border-[#DDE2E8] px-3 py-2 text-sm"
                        aria-label="Filtruj media"
                    />
                    <button
                        type="button"
                        onClick={() => setFilter('all')}
                        className={`rounded-lg px-3 py-2 text-xs ${filter === 'all' ? 'bg-[#1D5394] text-white' : 'bg-[#F4F7FA] text-[#5A6A7E]'}`}
                    >
                        Wszystkie
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilter('image')}
                        className={`rounded-lg px-3 py-2 text-xs ${filter === 'image' ? 'bg-[#1D5394] text-white' : 'bg-[#F4F7FA] text-[#5A6A7E]'}`}
                    >
                        Obrazy
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilter('video')}
                        className={`rounded-lg px-3 py-2 text-xs ${filter === 'video' ? 'bg-[#1D5394] text-white' : 'bg-[#F4F7FA] text-[#5A6A7E]'}`}
                    >
                        Wideo
                    </button>
                </div>

                {filteredAssets.length === 0 ? (
                    <div className="rounded-lg border border-[#E8ECF0] bg-[#F9FBFD] p-6 text-center text-sm text-[#5A6A7E]">
                        Brak mediów spełniających filtr.
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {filteredAssets.map((asset) => (
                            <article
                                key={asset.id}
                                className="overflow-hidden rounded-xl border border-[#E8ECF0] bg-white"
                            >
                                <div className="relative h-40 bg-[#F4F7FA]">
                                    {asset.mediaType === 'video' ? (
                                        <video
                                            src={asset.cdnUrl || asset.url}
                                            poster={asset.posterUrl ?? undefined}
                                            controls
                                            preload="metadata"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <Image
                                            src={asset.cdnUrl || asset.url}
                                            alt={asset.originalName || asset.filename}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                        />
                                    )}
                                    <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[11px] text-[#1A2332]">
                                        {asset.mediaType === 'video' ? (
                                            <span className="inline-flex items-center gap-1">
                                                <Film size={12} /> Video
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1">
                                                <ImageIcon size={12} /> Image
                                            </span>
                                        )}
                                    </span>
                                </div>
                                <div className="space-y-2 p-3">
                                    <p className="truncate text-sm font-medium text-[#1A2332]">
                                        {asset.originalName || asset.filename}
                                    </p>
                                    <p className="text-xs text-[#5A6A7E]">
                                        {asset.mimeType} • {formatBytes(asset.sizeBytes)}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#DDE2E8] px-2 py-1 text-xs text-[#5A6A7E] hover:bg-[#F4F7FA]">
                                            <RefreshCw size={12} /> Podmień
                                            <input
                                                type="file"
                                                accept={
                                                    asset.mediaType === 'video'
                                                        ? 'video/*'
                                                        : 'image/*'
                                                }
                                                className="hidden"
                                                onChange={(event) => {
                                                    const replacement = event.target.files?.[0];
                                                    if (replacement) {
                                                        void handleReplace(asset.id, replacement);
                                                    }
                                                    event.currentTarget.value = '';
                                                }}
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => void handleDelete(asset.id)}
                                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 size={12} /> Usuń
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle size={14} />
                Wideo powyżej 50MB wysyłane jest chunkami (resumable). Dla streamingu HLS/DASH użyj
                manifestów jako źródła w odtwarzaczu po stronie frontendowej.
            </p>
        </div>
    );
}
