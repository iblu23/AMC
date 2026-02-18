import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSectionPhotos } from '../../hooks/useGallerySections';
import { GlassPanel } from '../shared/GlassPanel';

const CenterGallery = () => {
    const { photos, loading } = useSectionPhotos('our_center', { fallbackToImages: true });

    const galleryImageUrls = useMemo(() => {
        return photos.map((photo) => {
            const url = photo.url;
            return url.startsWith('/') || url.startsWith('http') ? url : `/${url}`;
        });
    }, [photos]);

    const slotCount = 4;
    const safeLength = galleryImageUrls.length;
    const [currentSet, setCurrentSet] = useState(() => {
        return Array.from({ length: slotCount }, (_, i) => Math.min(i, Math.max(safeLength - 1, 0)));
    });

    useEffect(() => {
        // Re-initialize when photo count changes so indices stay in bounds
        setCurrentSet(Array.from({ length: slotCount }, (_, i) => Math.min(i, Math.max(safeLength - 1, 0))));
    }, [safeLength]);

    useEffect(() => {
        if (safeLength <= slotCount) return;

        const interval = setInterval(() => {
            setCurrentSet((prev) => {
                const currentSetIndices = new Set(prev);
                const availableIndices = Array.from(
                    { length: safeLength },
                    (_, i) => i
                ).filter((i) => !currentSetIndices.has(i));

                if (availableIndices.length < slotCount) return prev;

                for (let i = availableIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [availableIndices[i], availableIndices[j]] = [
                        availableIndices[j],
                        availableIndices[i],
                    ];
                }

                return availableIndices.slice(0, slotCount);
            });
        }, 5000);

        return () => clearInterval(interval);
    }, [safeLength]);

    if (loading) {
        return (
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 min-h-[600px] flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (galleryImageUrls.length === 0) {
        return null;
    }

    return (
        <GlassPanel data-bp="center-gallery" showDecorations={false} hoverScale={1.01} hoverY={-2}>
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 blur-[100px] rounded-full" />

            {/* Gallery Grid for Innovation — with luxury photo effects */}
            <div className="relative z-10 grid grid-cols-2 gap-4">
                                {/* Large top image */}
                                <div className="col-span-2 overflow-hidden rounded-[2.5rem] h-80 relative group/img">
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentSet[0]}
                                            initial={{
                                                opacity: 0,
                                                scale: 0.95,
                                                filter: 'blur(6px)',
                                            }}
                                            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                                            exit={{ opacity: 0, scale: 0.95, filter: 'blur(4px)' }}
                                            transition={{ duration: 1 }}
                                            className="absolute inset-0"
                                        >
                                            <img
                                                src={galleryImageUrls[currentSet[0]]}
                                                alt="Sala Operacyjna AMC"
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                                width={800}
                                                height={600}
                                                loading="eager"
                                                decoding="async"
                                            />
                                            {/* Diamond shimmer on entry */}
                                            <motion.div
                                                className="absolute inset-0 pointer-events-none overflow-hidden"
                                                initial={{ opacity: 1 }}
                                                animate={{ opacity: 0 }}
                                                transition={{ duration: 1.5, delay: 0.3 }}
                                            >
                                                <div
                                                    className="absolute inset-0"
                                                    style={{
                                                        background:
                                                            'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.06) 38%, rgba(200,168,130,0.1) 42%, rgba(255,255,255,0.25) 46%, rgba(201,168,154,0.12) 50%, rgba(255,255,255,0.25) 54%, rgba(200,168,130,0.1) 58%, rgba(255,255,255,0.06) 62%, transparent 70%)',
                                                        animation:
                                                            'photoFxDiamondSweep 1.4s ease-in-out forwards',
                                                    }}
                                                />
                                            </motion.div>
                                        </motion.div>
                                    </AnimatePresence>
                                    {/* Warm cinematic vignette */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 40%, rgba(138,117,104,0.2) 100%), linear-gradient(to top, rgba(138,117,104,0.35) 0%, transparent 30%)',
                                        }}
                                    />
                                    {/* Inner glow on hover */}
                                    <div
                                        className="absolute inset-0 rounded-[2.5rem] pointer-events-none opacity-0 group-hover/img:opacity-100 transition-opacity duration-500"
                                        style={{
                                            boxShadow:
                                                'inset 0 0 40px rgba(201,168,154,0.2), inset 0 0 80px rgba(178,155,137,0.08)',
                                        }}
                                    />
                                </div>

                                {/* Small left image */}
                                <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentSet[1]}
                                            initial={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
                                            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                                            exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
                                            transition={{ duration: 0.8 }}
                                            className="absolute inset-0"
                                        >
                                            <img
                                                src={galleryImageUrls[currentSet[1]]}
                                                alt="Sprzęt Medyczny"
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                                width={400}
                                                height={300}
                                                loading="eager"
                                                decoding="async"
                                            />
                                        </motion.div>
                                    </AnimatePresence>
                                    {/* Warm vignette */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 45%, rgba(138,117,104,0.25) 100%)',
                                        }}
                                    />
                                    {/* Shimmer sweep on hover */}
                                    <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover/img:opacity-100" />
                                </div>

                                {/* Small right image */}
                                <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentSet[2]}
                                            initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
                                            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                                            exit={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
                                            transition={{ duration: 0.8 }}
                                            className="absolute inset-0"
                                        >
                                            <img
                                                src={galleryImageUrls[currentSet[2]]}
                                                alt="Nowoczesny Sprzęt"
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                                width={400}
                                                height={300}
                                                loading="eager"
                                                decoding="async"
                                            />
                                        </motion.div>
                                    </AnimatePresence>
                                    {/* Warm vignette */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 45%, rgba(138,117,104,0.25) 100%)',
                                        }}
                                    />
                                    {/* Shimmer sweep on hover */}
                                    <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover/img:opacity-100" />
                                </div>

                                {/* Large bottom image */}
                                <div className="col-span-2 overflow-hidden rounded-[2rem] h-64 relative group/img">
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentSet[3]}
                                            initial={{
                                                opacity: 0,
                                                scale: 0.95,
                                                filter: 'blur(6px)',
                                            }}
                                            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                                            exit={{ opacity: 0, scale: 0.95, filter: 'blur(4px)' }}
                                            transition={{ duration: 1 }}
                                            className="absolute inset-0"
                                        >
                                            <img
                                                src={galleryImageUrls[currentSet[3]]}
                                                alt="Gabinet Zabiegowy"
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                                width={800}
                                                height={400}
                                                loading="eager"
                                                decoding="async"
                                            />
                                            {/* Diamond shimmer on entry */}
                                            <motion.div
                                                className="absolute inset-0 pointer-events-none overflow-hidden"
                                                initial={{ opacity: 1 }}
                                                animate={{ opacity: 0 }}
                                                transition={{ duration: 1.5, delay: 0.3 }}
                                            >
                                                <div
                                                    className="absolute inset-0"
                                                    style={{
                                                        background:
                                                            'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.06) 38%, rgba(200,168,130,0.1) 42%, rgba(255,255,255,0.25) 46%, rgba(201,168,154,0.12) 50%, rgba(255,255,255,0.25) 54%, rgba(200,168,130,0.1) 58%, rgba(255,255,255,0.06) 62%, transparent 70%)',
                                                        animation:
                                                            'photoFxDiamondSweep 1.4s ease-in-out forwards',
                                                    }}
                                                />
                                            </motion.div>
                                        </motion.div>
                                    </AnimatePresence>
                                    {/* Warm cinematic vignette */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 40%, rgba(138,117,104,0.2) 100%), linear-gradient(to top, rgba(138,117,104,0.3) 0%, transparent 25%)',
                                        }}
                                    />
                                    {/* Inner glow on hover */}
                                    <div
                                        className="absolute inset-0 rounded-[2rem] pointer-events-none opacity-0 group-hover/img:opacity-100 transition-opacity duration-500"
                                        style={{
                                            boxShadow:
                                                'inset 0 0 40px rgba(201,168,154,0.2), inset 0 0 80px rgba(178,155,137,0.08)',
                                        }}
                                    />
                                    {/* Sparkle particles on hover */}
                                    <div className="photo-fx-sparkles absolute inset-0 pointer-events-none opacity-0 group-hover/img:opacity-100 transition-opacity duration-500" />
                                </div>
            </div>
        </GlassPanel>
    );
};

export default CenterGallery;
