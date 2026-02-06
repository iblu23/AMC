import { motion } from 'framer-motion';

interface DecorativeLineProps {
    variant?: 'primary' | 'secondary';
    delay?: number;
    className?: string;
}

export const DecorativeLine = ({
    variant = 'primary',
    delay = 0.2,
    className = '',
}: DecorativeLineProps) => {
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
