import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface ProcedureCardProps {
    categoryKey: string;
    subCategoryKey: string | null;
    itemKey: string;
    name?: string;
    image?: string;
    onClick: (e: React.MouseEvent) => void;
}

const ProcedureCard = ({
    categoryKey,
    subCategoryKey,
    itemKey,
    name,
    image,
    onClick,
}: ProcedureCardProps) => {
    const { t } = useTranslation();

    // Use the provided name from backend data, fallback to translation key
    const displayName =
        name ||
        t(
            subCategoryKey
                ? `proceduresDetailed.categories.${categoryKey}.subcategories.${subCategoryKey}.items.${itemKey}.name`
                : `proceduresDetailed.categories.${categoryKey}.items.${itemKey}.name`
        );

    return (
        <motion.div
            whileHover={{ scale: 1.05, zIndex: 10 }}
            transition={{
                type: 'spring',
                stiffness: 400,
                damping: 25,
            }}
            onClick={onClick}
            className="group/grid relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-primary/10 hover:border-primary/30 transition-all duration-300"
        >
            <img
                src={image || '/images/procedures/default.png'}
                alt={displayName}
                className="w-full h-full object-cover transition-transform duration-500 group-hover/grid:scale-110"
                width={400}
                height={400}
                loading="lazy"
                decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-60 group-hover/grid:opacity-90 transition-opacity duration-300" />
            <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                <p className="text-sm font-normal line-clamp-2">{displayName}</p>
            </div>
        </motion.div>
    );
};

export default ProcedureCard;
