import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGallery } from '../../hooks/useGallery';
import { getImageUrl } from '../../services/galleryApi';

const CenterGallery = () => {
    const { images, loading } = useGallery();

    const galleryImageUrls = useMemo(() => {
        return images.map((img) => getImageUrl(img.url));
    }, [images]);

    const [currentSet, setCurrentSet] = useState([0, 1, 2, 3]);

    useEffect(() => {
        if (galleryImageUrls.length <= 4) return;

        const interval = setInterval(() => {
            setCurrentSet((prev) => {
                const currentSetIndices = new Set(prev);
                const availableIndices = Array.from(
                    { length: galleryImageUrls.length },
                    (_, i) => i
                ).filter((i) => !currentSetIndices.has(i));

                if (availableIndices.length < 4) return prev;

                for (let i = availableIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [availableIndices[i], availableIndices[j]] = [
                        availableIndices[j],
                        availableIndices[i],
                    ];
                }

                return availableIndices.slice(0, 4);
            });
        }, 5000);

        return () => clearInterval(interval);
    }, [galleryImageUrls.length]);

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
        <motion.div
            data-bp="center-gallery"
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative group"
            whileHover={{
                scale: 1.01,
                y: -2,
                transition: { duration: 0.3, ease: 'easeOut' },
            }}
        >
            {/* Layer 0: Beige glow (behind purple) */}
            <div
                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                style={{
                    background:
                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                    opacity: '0.18',
                }}
            />

            {/* Layer 1: Glow effect */}
            <div
                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: 'var(--glow-opacity, 0.35)',
                }}
            />

            {/* Layer 2: Gradient border */}
            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            {/* Layer 3: Main panel */}
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                    <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                        {/* Layer 5: Inner Glass Panel */}
                        <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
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
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default CenterGallery;
