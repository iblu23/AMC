'use client';

import Image from 'next/image';
import { ReactVideoPlayer } from '@/lib/video-player';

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

export default function TreatmentMediaSection({ title, items }: TreatmentMediaSectionProps) {
    if (items.length === 0) {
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
                {items.map((media) => (
                    <article
                        key={media.id}
                        className="overflow-hidden rounded-2xl border border-white/45 bg-white/70 p-3 shadow-[0_16px_34px_rgba(15,23,42,0.16)] backdrop-blur-md"
                    >
                        <div className="overflow-hidden rounded-xl border border-white/55 bg-slate-100">
                            {media.type === 'image' && (
                                <div className="relative aspect-[16/10]">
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
                                <ReactVideoPlayer
                                    className="h-full w-full"
                                    ariaLabel={media.alt}
                                    poster={media.thumbnailUrl}
                                    preload="metadata"
                                    controls
                                    sources={[{ src: media.url }]}
                                />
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
