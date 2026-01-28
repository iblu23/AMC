import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Contact = () => {
    const { t } = useTranslation();

    return (
        <section id="kontakt" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-bold text-primary mb-4"
                    >
                        {t('contact.title')} <span className="text-primary">{t('contact.titleHighlight')}</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-purple mx-auto rounded-full mb-6" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="bg-card/80 dark:bg-card/60 p-12 rounded-3xl shadow-xl border border-primary/10"
                    >
                        <h3 className="text-2xl font-bold text-primary mb-8">{t('contact.info.title')}</h3>
                        <div className="space-y-8">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <MapPin className="text-rose-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">{t('contact.info.labels.address')}</p>
                                    <p className="text-[#5a4565]">{t('footer.address')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Phone className="text-blue-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">{t('contact.info.labels.phone')}</p>
                                    <p className="text-[#5a4565]">{t('footer.phone')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Mail className="text-purple-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">{t('contact.info.labels.email')}</p>
                                    <p className="text-[#5a4565]">{t('footer.email')}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Clock className="text-amber-500" size={32} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">{t('contact.info.labels.hours')}</p>
                                    <p className="text-[#5a4565]">{t('contact.info.hours.weekdays')}</p>
                                    <p className="text-[#5a4565]">{t('contact.info.hours.saturday')}</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <form className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <input type="text" placeholder={t('contact.form.name')} className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                                <input type="email" placeholder={t('contact.form.email')} className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                            </div>
                            <input type="text" placeholder={t('contact.form.subject')} className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                            <textarea placeholder={t('contact.form.message')} rows={5} className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors resize-none"></textarea>
                            <button className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-lg shadow-primary/20 hover:shadow-xl transition-all hover:scale-[1.02]">
                                {t('contact.form.submit')}
                            </button>
                        </form>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Contact;
