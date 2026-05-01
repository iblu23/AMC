'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SmartImage from '@/components/images/SmartImage';
import { safeMediaSrc } from '@/utils/mediaUrl';
import type { TreatmentStructuredSectionMediaItem } from '@/features/procedures/utils/treatmentStructuredSections';

interface StructuredSectionImageCarouselProps {
    items: TreatmentStructuredSectionMediaItem[];
    sectionTitle: string;
}

const StructuredSectionImageCarousel = memo(function StructuredSectionImageCarousel({
    items,
    sectionTitle,
}: StructuredSectionImageCarouselProps) {
    const safeItems = useMemo(() => items.filter((item) => item.url.trim().length > 0), [items]);

    const hasVideo = useMemo(() => safeItems.some((i) => i.type === 'video'), [safeItems]);

    // Only register the VideoPlayer dynamic chunk when the carousel actually contains
    // video items — prevents the chunk from being fetched for image-only procedures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const VideoPlayer = useMemo(
        () => (hasVideo ? dynamic(() => import('@/components/VideoPlayer'), { ssr: false }) : null),
        [hasVideo]
    );

    const [activeIndex, setActiveIndex] = useState(0);

    const canPaginate = safeItems.length > 1;

    const goPrev = useCallback(() => {
        if (!canPaginate) return;
        setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length);
    }, [canPaginate, safeItems.length]);

    const goNext = useCallback(() => {
        if (!canPaginate) return;
        setActiveIndex((prev) => (prev + 1) % safeItems.length);
    }, [canPaginate, safeItems.length]);

    const handleIndicatorClick = useCallback((index: number) => {
        setActiveIndex(index);
    }, []);

    if (safeItems.length === 0) {
        return null;
    }

    const clampedIndex = Math.min(activeIndex, safeItems.length - 1);
    const activeItem = safeItems[clampedIndex];

    return (
        <div className="space-y-3">
            <div className="relative overflow-hidden rounded-[1.1rem] border border-[rgba(206,163,120,0.45)] bg-[linear-gradient(140deg,rgba(255,255,255,0.78)_0%,rgba(248,250,252,0.7)_45%,rgba(241,245,249,0.62)_100%)] shadow-[0_24px_48px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-[20px]">
                <div
                    className="pointer-events-none absolute inset-0 z-10 opacity-70"
                    style={{
                        background:
                            'radial-gradient(circle at 14% 16%, rgba(119,82,98,0.2) 0%, transparent 45%), radial-gradient(circle at 84% 0%, rgba(206,163,120,0.26) 0%, transparent 42%), linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 36%)',
                    }}
                    aria-hidden="true"
                />
                <div className="relative aspect-video p-2 sm:p-2.5">
                    <div className="relative h-full w-full overflow-hidden rounded-[0.95rem] border border-white/65 bg-[linear-gradient(165deg,rgba(255,255,255,0.92)_0%,rgba(245,248,252,0.8)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                        {activeItem.type === 'video' && VideoPlayer ? (
                            <VideoPlayer
                                src={safeMediaSrc(activeItem.url)}
                                poster={
                                    activeItem.posterUrl
                                        ? safeMediaSrc(activeItem.posterUrl)
                                        : undefined
                                }
                                captions={activeItem.captions}
                                title={activeItem.alt || sectionTitle}
                                className="h-full w-full rounded-none border-0 object-cover shadow-none"
                            />
                        ) : (
                            <SmartImage
                                src={safeMediaSrc(activeItem.url)}
                                alt={activeItem.alt || sectionTitle}
                                fill
                                sizes="(max-width: 768px) 100vw, 70vw"
                                className="object-cover"
                            />
                        )}
                    </div>
                </div>
                {canPaginate ? (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            className="absolute left-3 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(206,163,120,0.55)] bg-[rgba(255,255,255,0.82)] text-[rgba(63,33,46,0.9)] shadow-[0_8px_20px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-md transition duration-200 ease-in-out hover:scale-[1.03] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                            aria-label="Previous image"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            className="absolute right-3 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(206,163,120,0.55)] bg-[rgba(255,255,255,0.82)] text-[rgba(63,33,46,0.9)] shadow-[0_8px_20px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-md transition duration-200 ease-in-out hover:scale-[1.03] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e]"
                            aria-label="Next image"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </>
                ) : null}
            </div>

            {canPaginate ? (
                <div className="flex items-center justify-center gap-2 rounded-full border border-white/55 bg-white/55 px-3 py-2 shadow-[0_8px_18px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.72)] backdrop-blur-md">
                    {safeItems.map((item, index) => (
                        <button
                            key={`${item.url}-${index}`}
                            type="button"
                            onClick={() => handleIndicatorClick(index)}
                            aria-label={`Show image ${index + 1}`}
                            className={`h-2.5 rounded-full transition-all duration-200 ${
                                index === clampedIndex
                                    ? 'w-7 bg-[linear-gradient(90deg,rgba(119,82,98,0.92),rgba(206,163,120,0.95))] shadow-[0_3px_10px_rgba(91,59,74,0.3)]'
                                    : 'w-2.5 bg-[rgba(119,82,98,0.34)] hover:bg-[rgba(119,82,98,0.5)]'
                            }`}
                        />
                    ))}
                </div>
            ) : null}
        </div>
    );
});

export default StructuredSectionImageCarousel;
