import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const Pricing = () => {
    const { t } = useTranslation();

    const prices = [
        {
            category: t('pricing.categories.face'),
            items: [
                { name: t('pricing.items.deepPlane'), price: 'od 25 000 zł' },
                { name: t('pricing.items.eyelids'), price: 'od 5 000 zł' },
                { name: t('pricing.items.ears'), price: 'od 4 500 zł' },
            ],
        },
        {
            category: t('pricing.categories.breast'),
            items: [
                { name: t('pricing.items.implants'), price: 'od 18 000 zł' },
                { name: t('pricing.items.lift'), price: 'od 15 000 zł' },
                { name: t('pricing.items.reduction'), price: 'od 16 000 zł' },
            ],
        },
        {
            category: t('pricing.categories.body'),
            items: [
                { name: t('pricing.items.tummy'), price: 'od 18 000 zł' },
                { name: t('pricing.items.lipo'), price: 'od 7 000 zł' },
                { name: t('pricing.items.arms'), price: 'od 10 000 zł' },
            ],
        },
    ];

    return (
        <section id="cennik" className="py-6 bg-background relative">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="security-pillar-card px-8 sm:px-10 py-8 rounded-3xl text-center mx-auto bg-white dark:bg-[#201526] border border-primary/10 ring-1 ring-primary/10 shadow-lg shadow-primary/10 mb-4"
                    >
                        <h2 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent leading-tight py-2">
                            {t('pricing.title')}{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                                {t('pricing.titleHighlight')}
                            </span>
                        </h2>
                    </motion.div>
                    <p className="text-[#5a4565] italic mt-4">{t('pricing.disclaimer')}</p>
                </div>

                <div className="space-y-12">
                    {prices.map((cat, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.1 }}
                        >
                            <h3 className="text-2xl font-normal text-primary mb-6 border-b border-primary/10 pb-2">
                                {cat.category}
                            </h3>
                            <div className="space-y-4">
                                {cat.items.map((item, i) => (
                                    <div
                                        key={i}
                                        className="flex justify-between items-center group"
                                    >
                                        <span className="text-[#5a4565] group-hover:text-primary transition-colors">
                                            {item.name}
                                        </span>
                                        <div className="flex-grow mx-4 border-b border-dotted border-primary/10" />
                                        <span className="font-normal text-primary">
                                            {item.price}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </div>

                <div className="mt-16 text-center">
                    <button className="bg-primary text-primary-foreground px-10 py-4 rounded-full font-normal shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105">
                        {t('pricing.downloadButton')}
                    </button>
                </div>
            </div>
        </section>
    );
};

export default Pricing;
