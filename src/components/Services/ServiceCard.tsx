import { motion } from 'framer-motion';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { ServiceItem } from '../../data/servicesData';

interface ServiceCardProps {
    service: ServiceItem;
    isActive?: boolean;
    position?: 'center' | 'left' | 'right' | 'far';
    index?: number;
}

const ServiceCard = ({
    service,
    isActive = false,
    position = 'center',
    index = 0,
}: ServiceCardProps) => {
    const { t, i18n } = useTranslation();
    const locale = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    // Calculate position and styling based on carousel position
    const getCardStyles = () => {
        switch (position) {
            case 'center':
                return {
                    scale: 1,
                    opacity: 1,
                    zIndex: 20,
                    translateX: 0,
                    rotateY: 0,
                };
            case 'left':
                return {
                    scale: 0.85,
                    opacity: 0.7,
                    zIndex: 10,
                    translateX: '-60%',
                    rotateY: 25,
                };
            case 'right':
                return {
                    scale: 0.85,
                    opacity: 0.7,
                    zIndex: 10,
                    translateX: '60%',
                    rotateY: -25,
                };
            case 'far':
                return {
                    scale: 0.7,
                    opacity: 0,
                    zIndex: 0,
                    translateX: 0,
                    rotateY: 0,
                };
            default:
                return {
                    scale: 0.7,
                    opacity: 0,
                    zIndex: 0,
                    translateX: 0,
                    rotateY: 0,
                };
        }
    };

    const cardStyles = getCardStyles();

    return (
        <motion.div
            initial={false}
            animate={cardStyles}
            transition={{
                type: 'spring',
                stiffness: 260,
                damping: 20,
                duration: 0.6,
            }}
            className="absolute inset-0 flex items-center justify-center"
            style={{
                transformStyle: 'preserve-3d',
                perspective: '1000px',
            }}
        >
            <Link
                href={`/${locale}/procedures`}
                className="relative group block w-full max-w-sm"
                tabIndex={isActive ? 0 : -1}
                aria-hidden={!isActive}
            >
                <motion.div
                    whileHover={isActive ? { scale: 1.05, y: -5 } : undefined}
                    className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300"
                >
                    {/* Glow effect */}
                    <div
                        className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                        style={{
                            background:
                                'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                            opacity: 'var(--glow-opacity, 0.35)',
                        }}
                    />

                    <div className="relative z-10 p-8 md:p-10">
                        {/* Interior Glass Panel */}
                        <div className="rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300">
                            {/* Icon */}
                            <motion.div
                                animate={{ y: [0, -8, 0] }}
                                transition={{
                                    duration: 3,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                    delay: index * 0.2,
                                }}
                                className="relative mb-6"
                            >
                                <div className="relative inline-flex p-4 rounded-2xl bg-white/50 dark:bg-white/10 shadow-lg group-hover:shadow-xl transition-all duration-300">
                                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    <div className="relative z-10">{service.icon}</div>
                                </div>
                            </motion.div>

                            {/* Title */}
                            <h3 className="text-2xl font-bold mb-3 text-slate-900 dark:text-white group-hover:text-primary transition-colors duration-300">
                                {t(`services.${service.key}.title`)}
                            </h3>

                            {/* Description */}
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                                {t(`services.${service.key}.description`)}
                            </p>

                            {/* CTA */}
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-primary uppercase tracking-wider">
                                    {t('services.learnMore')}
                                </span>
                                <motion.div
                                    whileHover={{ x: 5 }}
                                    className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300"
                                >
                                    <svg
                                        className="w-4 h-4 text-primary"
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
                                </motion.div>
                            </div>

                            {/* Shimmer effect */}
                            <motion.div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%)',
                                }}
                                initial={{ x: '-100%' }}
                                whileHover={{ x: '200%' }}
                                transition={{
                                    duration: 1.5,
                                    ease: 'easeInOut',
                                }}
                            />
                        </div>
                    </div>
                </motion.div>
            </Link>
        </motion.div>
    );
};

export default ServiceCard;
