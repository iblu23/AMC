'use client';

import { motion } from 'framer-motion';
import { LuxuryDivider } from './LuxuryDivider';

interface DecorativeLineProps {
    variant?: 'primary' | 'secondary';
    delay?: number;
    className?: string;
    /** Use the new luxury ornamental divider instead of a plain gradient bar */
    luxury?: boolean;
    /** LuxuryDivider motif variant (only when luxury=true) */
    luxuryVariant?: 'diamond' | 'ellipse' | 'crescents' | 'minimal' | 'flourish';
    /** Use champagne/gold tones (only when luxury=true) */
    champagne?: boolean;
}

export const DecorativeLine = ({
    variant = 'primary',
    delay = 0.2,
    className = '',
    luxury = true,
    luxuryVariant = 'diamond',
    champagne = false,
}: DecorativeLineProps) => {
    if (luxury) {
        return (
            <LuxuryDivider
                variant={luxuryVariant}
                delay={delay}
                className={className}
                champagne={champagne}
                width={200}
            />
        );
    }

    // 2 color bands — uses dedicated line color tokens (independent from CTA buttons)
    const gradient =
        variant === 'primary'
            ? 'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)';

    return (
        <motion.div
            className={`h-[2px] w-20 mx-auto ${className}`}
            style={{ background: gradient }}
            initial={{ width: 0, opacity: 0 }}
            whileInView={{ width: 80, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay }}
        />
    );
};
