import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ContactInfo = () => {
    const { t } = useTranslation();

    return (
        <div className="bg-card/80 dark:bg-card/60 p-12 rounded-3xl shadow-xl border border-primary/10">
            <h3 className="text-2xl font-normal text-primary mb-8">
                {t('contact.info.title')}
            </h3>
            <div className="space-y-8">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <MapPin className="text-rose-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">
                            {t('contact.info.labels.address')}
                        </p>
                        <p className="text-[#5a4565]">{t('footer.address')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Phone className="text-blue-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">
                            {t('contact.info.labels.phone')}
                        </p>
                        <p className="text-[#5a4565]">{t('footer.phone')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Mail className="text-purple-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">
                            {t('contact.info.labels.email')}
                        </p>
                        <p className="text-[#5a4565]">{t('footer.email')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Clock className="text-amber-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">
                            {t('contact.info.labels.hours')}
                        </p>
                        <p className="text-[#5a4565]">
                            {t('contact.info.hours.weekdays')}
                        </p>
                        <p className="text-[#5a4565]">
                            {t('contact.info.hours.saturday')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactInfo;
