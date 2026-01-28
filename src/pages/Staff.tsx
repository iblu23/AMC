import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const StaffPage = () => {
    const { t } = useTranslation();

    const teamImages = useMemo(() => {
        const imports = import.meta.glob('../../team/*.jpg', {
            eager: true,
            import: 'default',
        }) as Record<string, string>;

        return Object.keys(imports)
            .sort()
            .map((key) => imports[key]);
    }, []);

    const specialists = teamImages.map((image, index) => ({
        name: `${t('staff.member.name')} ${index + 1}`,
        role: t('staff.member.role'),
        image,
        bio: t('staff.member.bio'),
    }));

    return (
        <div className="pt-32 pb-24 min-h-screen bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white mb-6">
                        {t('staff.title')}{' '}
                        <span className="text-gradient">{t('staff.titleHighlight')}</span>
                    </h1>
                    <p className="text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                        {t('staff.subtitle')}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {specialists.map((member, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="group relative overflow-hidden rounded-3xl bg-[#f4eef8] dark:bg-[#1d101f] border border-[#e1d3eb]/60 dark:border-[#3a2444] shadow-lg"
                        >
                            <img
                                src={member.image}
                                alt={member.name}
                                className="w-full h-80 object-cover transition-all duration-500 transform group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-6 backdrop-blur-sm">
                                <h3 className="text-white font-normal text-xl">{member.name}</h3>
                                <p className="text-primary font-medium mb-2">{member.role}</p>
                                <p className="text-gray-200 text-sm">{member.bio}</p>
                            </div>
                            <div className="p-6 bg-white/70 dark:bg-[#271732] group-hover:hidden">
                                <h3 className="text-slate-900 dark:text-white font-normal text-xl">
                                    {member.name}
                                </h3>
                                <p className="text-primary font-medium">{member.role}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default StaffPage;
