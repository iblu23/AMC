'use client';

import { motion } from 'framer-motion';
import { memo } from 'react';

const FacialSilhouette = memo(({ className = '', style = {} }: { className?: string, style?: React.CSSProperties }) => {
    return (
        <motion.div
            className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
            style={style}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 2, ease: 'easeOut' }}
        >
            <svg
                viewBox="0 0 1000 1000"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute w-full h-full object-cover opacity-[0.07] mix-blend-multiply dark:mix-blend-soft-light"
                preserveAspectRatio="xMidYMid slice"
            >
                {/* Abstract continuous line art suggesting a face profile */}
                <motion.path
                    d="M300,800 
                       C250,700 280,600 350,550 
                       C400,510 420,480 400,400 
                       C380,320 450,250 550,250 
                       C650,250 700,350 680,450 
                       C660,550 750,650 800,800"
                    stroke="url(#gradient-line)"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 3, ease: 'easeInOut', delay: 1 }}
                />

                {/* Soft filled shapes for volume */}
                <motion.path
                    d="M350,550 
                       Q450,500 550,550 T750,550
                       Q700,750 550,850 T350,550 Z"
                    fill="url(#gradient-fill)"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 0.5 }}
                    transition={{ duration: 4, ease: 'easeOut', delay: 0.5 }}
                    filter="url(#blur-large)"
                />

                <defs>
                    <linearGradient id="gradient-line" x1="300" y1="800" x2="800" y2="250" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#d8b4fe" stopOpacity="0.2" />
                    </linearGradient>
                    <linearGradient id="gradient-fill" x1="550" y1="550" x2="550" y2="850" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#f3e8ff" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#fae8ff" stopOpacity="0" />
                    </linearGradient>
                    <filter id="blur-large" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="40" />
                    </filter>
                </defs>
            </svg>
        </motion.div>
    );
});

FacialSilhouette.displayName = 'FacialSilhouette';

export default FacialSilhouette;
