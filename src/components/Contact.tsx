'use client';

import { useTranslation } from 'react-i18next';
import ContactInfo from './ContactInfo';
import ContactForm from './ContactForm';
import SectionIntroBackground from './SectionIntroBackground';
import SectionIntroPanel from './SectionIntroPanel';

const Contact = () => {
    const { t } = useTranslation();

    return (
        <section id="kontakt" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="contact" />
                    <SectionIntroPanel
                        title={t('contact.title')}
                        highlight={t('contact.titleHighlight')}
                    />
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                    <ContactInfo />
                    <ContactForm />
                </div>
            </div>
        </section>
    );
};

export default Contact;
