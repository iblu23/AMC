import { motion } from 'framer-motion';
import { ClipboardList, Bed, Coffee } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ForPatients = () => {
    const { t } = useTranslation();

    const info = [
        {
            icon: <ClipboardList className="text-blue-500" size={32} />,
            key: 'prep',
        },
        {
            icon: <Bed className="text-emerald-500" size={32} />,
            key: 'recovery',
        },
        {
            icon: <Coffee className="text-amber-500" size={32} />,
            key: 'stay',
        },
    ];

    return (
        <section id="dla-pacjentow" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="security-pillar-card px-8 sm:px-10 py-8 rounded-3xl text-center mx-auto bg-white dark:bg-[#201526] border border-primary/10 ring-1 ring-primary/10 shadow-lg shadow-primary/10 mb-8"
                >
                    <h2 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent leading-tight py-2">
                        {`${t('patients.title')} ${t('patients.titleHighlight')}`.trim()}
                    </h2>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {info.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{
                                type: 'spring',
                                stiffness: 600,
                                damping: 20,
                                delay: index * 0.1,
                            }}
                            whileHover={{
                                scale: 1.05,
                                zIndex: 10,
                            }}
                            className="group relative bg-white dark:bg-[#201526] p-8 rounded-3xl text-center cursor-pointer border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                        >
                            <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                                {item.icon}
                            </div>
                            <h3 className="text-xl font-normal text-primary mb-4 subpixel-antialiased uppercase tracking-wide">
                                {t(`patients.items.${item.key}.title`)}
                            </h3>
                            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                                {t(`patients.items.${item.key}.desc`)}
                            </p>
                            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ForPatients;
