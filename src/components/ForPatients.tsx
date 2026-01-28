import { motion } from 'framer-motion';
import { ClipboardList, Bed, Coffee, CreditCard } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ForPatients = () => {
    const { t } = useTranslation();

    const info = [
        {
            icon: <ClipboardList className="text-blue-500" size={32} />,
            key: 'prep'
        },
        {
            icon: <Bed className="text-emerald-500" size={32} />,
            key: 'recovery'
        },
        {
            icon: <Coffee className="text-amber-500" size={32} />,
            key: 'stay'
        },
        {
            icon: <CreditCard className="text-rose-500" size={32} />,
            key: 'finance'
        }
    ];

    return (
        <section id="dla-pacjentow" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-4">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-bold text-primary mb-4"
                    >
                        {t('patients.title')} <span className="text-primary">{t('patients.titleHighlight')}</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-purple mx-auto rounded-full mb-6" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {info.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="panel-glass-hover p-8 rounded-3xl text-center cursor-pointer"
                        >
                            <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                                {item.icon}
                            </div>
                            <h3 className="text-xl font-bold text-primary mb-4">{t(`patients.items.${item.key}.title`)}</h3>
                            <p className="text-[#5a4565] text-sm">{t(`patients.items.${item.key}.desc`)}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ForPatients;
