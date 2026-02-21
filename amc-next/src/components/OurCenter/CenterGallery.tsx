'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSectionPhotos } from '../../hooks/useGallerySections';

const ROTATE_MS = 5000;
const SLOT_COUNT = 4;

const CenterGallery = () => {
    const { photos, loading } = useSectionPhotos('our_center', { fallbackToImages: true });

    const images = useMemo(
        () =>
            photos.map((p) => ({
                url: p.url.startsWith('/') || p.url.startsWith('http') ? p.url : `/${p.url}`,
                alt: p.alt_text || 'Art Medical Center',
            })),
        [photos]
    );

    const count = images.length;
    const visibleCount = Math.min(SLOT_COUNT, count);

    const buildSlots = useCallback(
        (offset: number) => Array.from({ length: visibleCount }, (_, i) => (offset + i) % count),
        [visibleCount, count]
    );

    const [offset, setOffset] = useState(0);
    const slots = useMemo(() => (count > 0 ? buildSlots(offset) : []), [count, offset, buildSlots]);

    useEffect(() => {
        if (count <= SLOT_COUNT) return;
        const id = setInterval(() => setOffset((o) => (o + SLOT_COUNT) % count), ROTATE_MS);
        return () => clearInterval(id);
    }, [count]);

    if (loading) {
        return (
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 min-h-[600px] flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (count === 0) return null;

    const slotConfig: Array<{
        colSpan: string;
        height: string;
        radius: string;
        alt: string;
        w: number;
        h: number;
    }> = [
        {
            colSpan: 'col-span-2',
            height: 'h-80',
            radius: 'rounded-[2.5rem]',
            alt: 'Sala Operacyjna AMC',
            w: 800,
            h: 600,
        },
        {
            colSpan: '',
            height: 'h-48',
            radius: 'rounded-[2rem]',
            alt: 'Sprzęt Medyczny',
            w: 400,
            h: 300,
        },
        {
            colSpan: '',
            height: 'h-48',
            radius: 'rounded-[2rem]',
            alt: 'Nowoczesny Sprzęt',
            w: 400,
            h: 300,
        },
        {
            colSpan: 'col-span-2',
            height: 'h-64',
            radius: 'rounded-[2rem]',
            alt: 'Gabinet Zabiegowy',
            w: 800,
            h: 400,
        },
    ];

    return (
        <div data-bp="center-gallery" className="relative group w-full">
            {/* Glow layer */}
            <div
                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: 'var(--glow-opacity, 0.35)',
                }}
            />

            {/* Main panel */}
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300 p-4">
                <div className="relative z-10 grid grid-cols-2 gap-4">
                    {slots.map((imgIdx, slotIdx) => {
                        const cfg = slotConfig[slotIdx];
                        const img = images[imgIdx];
                        if (!cfg || !img) return null;

                        return (
                            <div
                                key={slotIdx}
                                className={`${cfg.colSpan} overflow-hidden ${cfg.radius} ${cfg.height} relative group/img`}
                            >
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={imgIdx}
                                        src={img.url}
                                        alt={img.alt || cfg.alt}
                                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                        width={cfg.w}
                                        height={cfg.h}
                                        loading={slotIdx === 0 ? 'eager' : 'lazy'}
                                        decoding="async"
                                        initial={{ opacity: 0, scale: 0.97 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.97 }}
                                        transition={{ duration: 0.8, ease: 'easeInOut' }}
                                    />
                                </AnimatePresence>

                                {/* Warm cinematic vignette */}
                                <div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at center, transparent 40%, rgba(138,117,104,0.2) 100%), linear-gradient(to top, rgba(138,117,104,0.25) 0%, transparent 25%)',
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default CenterGallery;
