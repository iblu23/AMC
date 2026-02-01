import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { galleryImages } from '../../data/galleryImages';

const CenterGallery = () => {
    // State for cycling images
    const [currentSet, setCurrentSet] = useState([0, 1, 2, 3]);

    useEffect(() => {
        if (galleryImages.length <= 4) return;

        const interval = setInterval(() => {
            setCurrentSet((prev) => {
                // Use Set for O(1) lookup instead of array.includes
                const currentSetIndices = new Set(prev);
                const availableIndices = Array.from(
                    { length: galleryImages.length },
                    (_, i) => i
                ).filter((i) => !currentSetIndices.has(i));

                if (availableIndices.length < 4) return prev;

                // Fisher-Yates shuffle for better randomness and performance
                for (let i = availableIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [availableIndices[i], availableIndices[j]] = [
                        availableIndices[j],
                        availableIndices[i],
                    ];
                }

                return availableIndices.slice(0, 4);
            });
        }, 5000); // Change every 5 seconds

        return () => clearInterval(interval);
    }, []);

    return (
        <motion.div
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
            {/* Layer 1: Glow effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

            {/* Layer 2: Gradient border */}
            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            {/* Layer 3: Main panel */}
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                    {/* Layer 4: Interior Glass Panel */}
                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-purple-500/20 blur-[100px] rounded-full" />

                        {/* Gallery Grid for Innovation */}
                        <div className="relative z-10 grid grid-cols-2 gap-4">
                            {/* Large top image */}
                            <div className="col-span-2 overflow-hidden rounded-[2.5rem] h-80 relative group/img">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={currentSet[0]}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 1 }}
                                        src={
                                            galleryImages[currentSet[0]] ||
                                            'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
                                        }
                                        alt="Sala Operacyjna AMC"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                        loading="eager"
                                    />
                                </AnimatePresence>
                                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                            </div>

                            {/* Small left image */}
                            <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={currentSet[1]}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.8 }}
                                        src={
                                            galleryImages[currentSet[1]] ||
                                            'https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                        }
                                        alt="Sprzęt Medyczny"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                        loading="eager"
                                    />
                                </AnimatePresence>
                            </div>

                            {/* Small right image */}
                            <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={currentSet[2]}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        transition={{ duration: 0.8 }}
                                        src={
                                            galleryImages[currentSet[2]] ||
                                            'https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                        }
                                        alt="Nowoczesny Sprzęt"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                        loading="eager"
                                    />
                                </AnimatePresence>
                            </div>

                            {/* Large bottom image */}
                            <div className="col-span-2 overflow-hidden rounded-[2rem] h-64 relative group/img">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={currentSet[3]}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 1 }}
                                        src={
                                            galleryImages[currentSet[3]] ||
                                            'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                        }
                                        alt="Gabinet Zabiegowy"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                        loading="eager"
                                    />
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default CenterGallery;
