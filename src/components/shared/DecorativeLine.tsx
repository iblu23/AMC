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
            ? 'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)'
            : 'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)';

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
