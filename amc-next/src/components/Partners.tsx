'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';

const partnerLogos = [
    { name: 'EACS', src: '/partners/EACS.jpg', alt: 'European Academy of Cosmetic Surgery' },
    {
        name: 'Aesthetik Institut Berlin',
        src: '/partners/Logo-3-Aesthetik-Institut-Berlin.png',
        alt: 'Aesthetik Institut Berlin',
    },
    { name: 'PTLO', src: '/partners/PTLO.png', alt: 'PTLO' },
    { name: 'IPRAS', src: '/partners/ipras.jpg', alt: 'IPRAS' },
];

export default function Partners() {
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useInView(ref, { once: true, amount: 0.2 });

    return (
        <section ref={ref} className="py-16 relative z-10">
            <div className="max-w-6xl mx-auto px-4">
                <h2 className="text-center text-sm uppercase tracking-[0.3em] text-muted-foreground mb-12">
                    Partnerzy i Certyfikaty
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {partnerLogos.map((partner, i) => (
                        <motion.div
                            key={partner.name}
                            className="flex items-center justify-center p-6 rounded-2xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-sm border border-white/40 dark:border-primary/20 shadow-lg hover:shadow-xl transition-all duration-500"
                            initial={{ opacity: 0, y: 30 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <Image
                                src={partner.src}
                                alt={partner.alt}
                                width={120}
                                height={60}
                                className="max-h-12 w-auto object-contain opacity-70 hover:opacity-100 transition-opacity"
                            />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
