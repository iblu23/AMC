import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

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
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section - matching OurCenterContent */}
                <section className="relative pb-8 overflow-visible">
                    <div className="max-w-7xl mx-auto text-center px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                        <motion.h2
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="text-4xl sm:text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent mb-4 sm:mb-4 tracking-normal leading-[1.2] text-center overflow-visible py-3 sm:py-4 min-h-[1.2em] px-2"
                        >
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('pricing.title')}
                            </span>{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('pricing.titleHighlight')}
                            </span>
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                            className="text-base sm:text-xl md:text-2xl text-slate-700 dark:text-slate-300 mb-2 max-w-2xl sm:max-w-3xl mx-auto leading-relaxed subpixel-antialiased text-center px-4"
                        >
                            Prices are indicative and may change after consultation.
                        </motion.p>
                    </div>
                </section>

                <div className="space-y-12">
                    {prices.map((cat, idx) => (
                        <div key={idx}>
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
                        </div>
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
