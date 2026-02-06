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
    const gradient =
        variant === 'primary'
            ? 'linear-gradient(90deg, transparent, #B29B89, #a08a78, #c4ad9d, #B29B89, transparent)'
            : 'linear-gradient(90deg, transparent, #c4ad9d, #B29B89, #a08a78, #c4ad9d, transparent)';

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
