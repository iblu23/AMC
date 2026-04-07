import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { SharedElement } from './motion/SharedElement';
import SmartImage from '@/components/images/SmartImage';

interface ProcedureCardProps {
    categoryKey: string;
    subCategoryKey: string | null;
    itemKey: string;
    name?: string;
    image?: string;
    index?: number;
    onClick: (e: React.MouseEvent) => void;
}

const ProcedureCard = ({
    categoryKey,
    subCategoryKey,
    itemKey,
    name,
    image,
    index = 0,
    onClick,
}: ProcedureCardProps) => {
    const { t } = useTranslation();
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, { once: true, amount: 0.15 });

    const displayName =
        name ||
        t(
            subCategoryKey
                ? `proceduresDetailed.categories.${categoryKey}.subcategories.${subCategoryKey}.items.${itemKey}.name`
                : `proceduresDetailed.categories.${categoryKey}.items.${itemKey}.name`
        );

    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{
                duration: 0.5,
                delay: Math.min(index * 0.06, 0.4),
                ease: [0.22, 1, 0.36, 1],
            }}
        >
            <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                onClick={onClick}
                className="group/grid relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer border border-[color:var(--beige-medium-hex,#ddcab7)]/80 hover:border-[color:var(--beige-rich-hex,#d6b79a)] transition-all duration-500 shadow-[0_14px_28px_rgba(132,97,70,0.12)] hover:shadow-[0_18px_36px_rgba(132,97,70,0.2)]"
            >
                {/* Image */}
                <SharedElement layoutId={`procedure-image-${itemKey}`} className="w-full h-full">
                    <SmartImage
                        src={image || '/images/procedures/default.png'}
                        fallbackSrc="/images/procedures/general.webp"
                        alt={displayName}
                        fill
                        wrapperClassName="h-full w-full"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        blurSeed={displayName}
                        className="w-full h-full object-cover transition-all duration-700 group-hover/grid:scale-110 group-hover/grid:brightness-105"
                    />
                </SharedElement>

                {/* Multi-layer gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--beige-pearl-hex,#fbf7f1)]/85 via-[color:var(--beige-lightest-hex,#f6ede3)]/35 to-transparent opacity-80 group-hover/grid:opacity-95 transition-opacity duration-500" />
                <div className="absolute inset-0 bg-gradient-to-br from-[color:var(--beige-light-hex,#e8d9ca)]/35 via-transparent to-[color:var(--beige-rich-hex,#d6b79a)]/25 opacity-0 group-hover/grid:opacity-80 transition-opacity duration-500" />

                {/* Top shine effect */}
                <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-[color:var(--beige-pearl-hex,#fbf7f1)]/55 to-transparent opacity-0 group-hover/grid:opacity-100 transition-opacity duration-500" />

                {/* Shimmer on hover */}
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(105deg, transparent 40%, rgba(255, 245, 234, 0.68) 50%, transparent 60%)',
                    }}
                    initial={{ x: '-100%' }}
                    whileHover={{ x: '200%' }}
                    transition={{ duration: 1, ease: 'easeInOut' }}
                />

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
                    <div className="backdrop-blur-md bg-[color:var(--beige-pearl-hex,#fbf7f1)]/75 rounded-xl p-3 border border-[color:var(--beige-medium-hex,#ddcab7)]/70 group-hover/grid:bg-[color:var(--beige-lightest-hex,#f6ede3)]/90 group-hover/grid:border-[color:var(--beige-rich-hex,#d6b79a)] transition-all duration-300">
                        <SharedElement layoutId={`procedure-title-${itemKey}`}>
                            <p className="text-[color:var(--beige-ebony-hex,#3e2f25)] text-sm sm:text-base font-medium leading-snug line-clamp-2">
                                {displayName}
                            </p>
                        </SharedElement>

                        {/* Hover reveal arrow */}
                        <div className="flex items-center gap-1.5 mt-1.5 opacity-0 group-hover/grid:opacity-100 transition-all duration-300 translate-y-1 group-hover/grid:translate-y-0">
                            <span className="text-xs text-[color:var(--beige-dark-hex,#6f5542)]/90 font-medium tracking-wide uppercase">
                                {t('procedures.details', { defaultValue: 'Szczegóły' })}
                            </span>
                            <svg
                                className="w-3 h-3 text-[color:var(--beige-dark-hex,#6f5542)]/90"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5l7 7-7 7"
                                />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Corner accent */}
                <div className="absolute top-0 right-0 w-16 h-16 opacity-0 group-hover/grid:opacity-100 transition-opacity duration-500">
                    <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/75 shadow-lg shadow-[rgba(206,162,119,0.35)]" />
                </div>
            </motion.div>
        </motion.div>
    );
};

export default ProcedureCard;
