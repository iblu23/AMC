'use client';

import React, { memo } from 'react';
import { motion } from 'framer-motion';

interface SearchPromptTagProps {
    text?: string;
    className?: string;
}

const SearchPromptTag = memo(function SearchPromptTag({
    text = 'WYSZUKAJ ZABIEGU PO NAZWIE LUB SPRAWDŹ W CENNIKU CENĘ W INNEJ WALUCIE!',
    className = '',
}: SearchPromptTagProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
            className={`relative ${className}`}
        >
            {/* Outer glow layer */}
            <div
                className="absolute -inset-1 rounded-xl blur-md opacity-40"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(206,163,120,0.6) 0%, rgba(119,82,98,0.5) 50%, rgba(174,145,157,0.6) 100%)',
                }}
                aria-hidden
            />

            {/* Main glass container */}
            <div
                className="relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl"
                style={{
                    background:
                        'linear-gradient(145deg, rgba(255,253,250,0.78) 0%, rgba(252,248,242,0.65) 50%, rgba(250,245,238,0.58) 100%)',
                    backdropFilter: 'blur(16px) saturate(1.6)',
                    WebkitBackdropFilter: 'blur(16px) saturate(1.6)',
                    border: '1px solid rgba(206,163,120,0.22)',
                    boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.7), 0 4px 16px -4px rgba(63,33,46,0.08), 0 2px 6px -2px rgba(119,82,98,0.06)',
                }}
            >
                {/* Inner shimmer highlight */}
                <div
                    className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden"
                    aria-hidden
                >
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(105deg, transparent 40%, rgba(206,163,120,0.15) 50%, rgba(255,255,255,0.4) 55%, rgba(206,163,120,0.15) 60%, transparent 70%)',
                            backgroundSize: '200% 100%',
                            animation: 'shimmer 6s ease-in-out infinite',
                        }}
                    />
                </div>

                {/* Decorative left accent */}
                <div
                    className="flex-shrink-0 w-1.5 h-1.5 rounded-full"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(206,163,120,0.9) 0%, rgba(119,82,98,0.9) 100%)',
                        boxShadow: '0 0 6px rgba(206,163,120,0.4)',
                    }}
                    aria-hidden
                />

                {/* Text content */}
                <span
                    className="relative z-10 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-center leading-tight"
                    style={{
                        fontFamily: 'var(--font-body, sans-serif)',
                        color: 'rgba(63,33,46,0.85)',
                        textShadow: '0 1px 0 rgba(255,255,255,0.4)',
                    }}
                >
                    {text}
                </span>

                {/* Decorative right accent */}
                <div
                    className="flex-shrink-0 w-1.5 h-1.5 rounded-full"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(119,82,98,0.9) 0%, rgba(206,163,120,0.9) 100%)',
                        boxShadow: '0 0 6px rgba(119,82,98,0.3)',
                    }}
                    aria-hidden
                />

                {/* Bottom gradient line */}
                <div
                    className="absolute bottom-0 left-4 right-4 h-px rounded-full"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(206,163,120,0.5) 20%, rgba(174,145,157,0.4) 50%, rgba(206,163,120,0.5) 80%, transparent 100%)',
                    }}
                    aria-hidden
                />
            </div>

            {/* Keyframes for shimmer */}
            <style>{`
                @keyframes shimmer {
                    0%, 100% { background-position: 200% 0; }
                    50% { background-position: -200% 0; }
                }
            `}</style>
        </motion.div>
    );
});

export default SearchPromptTag;
