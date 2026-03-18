'use client';

import { memo } from 'react';
import { Mail, Phone, Smartphone, MapPin, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ContactInfo = memo(() => {
    const { t } = useTranslation();

    return (
        <div className="surface-elevated p-12 rounded-3xl shadow-xl">
            <h3 className="text-2xl font-normal text-primary mb-8">{t('contact.info.title')}</h3>
            <div className="space-y-8">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 surface-glass text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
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
                    <div className="w-12 h-12 surface-glass text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Phone className="text-blue-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">{t('contact.info.labels.phone')}</p>
                        <p className="text-[#5a4565]">{t('footer.phone')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 surface-glass text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Smartphone className="text-blue-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">
                            {t('contact.info.labels.mobile')}
                        </p>
                        <p className="text-[#5a4565]">{t('footer.phone2')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 surface-glass text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Mail className="text-primary" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">{t('contact.info.labels.email')}</p>
                        <p className="text-[#5a4565]">{t('footer.email')}</p>
                    </div>
                </div>
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 surface-glass text-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Clock className="text-amber-500" size={32} />
                    </div>
                    <div>
                        <p className="font-normal text-primary">{t('contact.info.labels.hours')}</p>
                        <p className="text-[#5a4565]">{t('contact.info.hours.weekdays')}</p>
                        <p className="text-[#5a4565]">{t('contact.info.hours.saturday')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
});

ContactInfo.displayName = 'ContactInfo';
export default ContactInfo;
