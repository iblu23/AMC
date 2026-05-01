'use client';

import { memo, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import type { VideoSource } from '@/lib/video-player/types';
import { safeMediaSrc } from '@/utils/mediaUrl';

const ReactVideoPlayer = dynamic(
    () => import('@/lib/video-player').then((mod) => mod.ReactVideoPlayer),
    { ssr: false }
);

export type TreatmentMediaType = 'image' | 'video' | 'document';

export interface TreatmentMediaResolved {
    id: string;
    type: TreatmentMediaType;
    url: string;
    thumbnailUrl?: string;
    alt: string;
    caption?: string;
}

interface TreatmentMediaSectionProps {
    title?: string;
    items: TreatmentMediaResolved[];
}

function normalizeMediaUrlForKey(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) {
        return '';
    }

    try {
        const parsed = new URL(trimmed, 'https://amc.local');
        const normalizedPath = parsed.pathname.replace(/\/+$/, '').toLowerCase();
        return `${parsed.host.toLowerCase()}${normalizedPath}`;
    } catch {
        return trimmed
            .replace(/[?#].*$/, '')
            .replace(/\/+$/, '')
            .toLowerCase();
    }
}

function inferVideoMime(url: string): VideoSource['type'] | undefined {
    const lower = url.split('?')[0]?.toLowerCase() ?? '';
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.webm')) return 'video/webm';
    if (lower.endsWith('.m3u8')) return 'application/vnd.apple.mpegurl';
    if (lower.endsWith('.mpd')) return 'application/dash+xml';
    return undefined;
}

// Memoized per-item video renderer.
// Stable `sources` reference prevents ReactVideoPlayer from tearing down the
// underlying <video> element on every parent re-render, which was a primary
// cause of the infinite "Loading video..." overlay.
const TreatmentMediaVideo = memo(function TreatmentMediaVideo({
    url,
    poster,
    alt,
}: {
    url: string;
    poster?: string;
    alt: string;
}) {
    const sources = useMemo<VideoSource[]>(
        () => [{ src: safeMediaSrc(url), type: inferVideoMime(url) }],
        [url]
    );
    const safePoster = useMemo(() => (poster ? safeMediaSrc(poster) : undefined), [poster]);

    return (
        <ReactVideoPlayer
            className="h-full w-full"
            ariaLabel={alt}
            poster={safePoster}
            preload="metadata"
            controls
            sources={sources}
            enableLazyLoad
            enableTouchGestures
        />
    );
});

export default function TreatmentMediaSection({ title, items }: TreatmentMediaSectionProps) {
    const dedupedItems = useMemo(() => {
        const unique: TreatmentMediaResolved[] = [];
        const seen = new Set<string>();

        for (const media of items) {
            const key = `${media.type}:${normalizeMediaUrlForKey(media.url)}`;
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            unique.push(media);
        }

        return unique;
    }, [items]);

    if (dedupedItems.length === 0) {
        return null;
    }

    return (
        <section aria-label="Related media" className="space-y-4">
            {title && title.trim().length > 0 ? (
                <h3
                    id="treatment-modal-media-title"
                    className="text-lg font-semibold tracking-tight text-slate-900"
                >
                    {title}
                </h3>
            ) : null}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {dedupedItems.map((media) => (
                    <article
                        key={media.id}
                        className="overflow-hidden rounded-2xl border border-white/45 bg-white/70 p-3 shadow-[0_16px_34px_rgba(15,23,42,0.16)] backdrop-blur-md [content-visibility:auto] [contain-intrinsic-size:320px]"
                    >
                        <div className="overflow-hidden rounded-xl border border-white/55 bg-slate-100">
                            {media.type === 'image' && (
                                <div className="relative aspect-video">
                                    <Image
                                        src={media.url}
                                        alt={media.alt}
                                        fill
                                        loading="lazy"
                                        className="h-full w-full object-cover"
                                        sizes="(max-width: 640px) 100vw, 50vw"
                                    />
                                </div>
                            )}
                            {media.type === 'video' && (
                                <div className="relative aspect-video">
                                    <div className="absolute inset-0">
                                        <TreatmentMediaVideo
                                            url={media.url}
                                            poster={media.thumbnailUrl}
                                            alt={media.alt}
                                        />
                                    </div>
                                </div>
                            )}
                            {media.type === 'document' && (
                                <a
                                    href={media.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex min-h-36 items-center justify-center px-4 text-center text-sm font-medium text-slate-900 underline-offset-4 transition duration-200 ease-in-out hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                >
                                    {media.alt}
                                </a>
                            )}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
