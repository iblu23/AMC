import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';

export const revalidate = 86400;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('nav.contact'),
        description:
            'Skontaktuj się z Art Medical Center w Szczecinie. Adres, telefon, email i formularz kontaktowy.',
        alternates: {
            canonical: `/${locale}/kontakt`,
            languages: { pl: '/pl/kontakt', en: '/en/kontakt', de: '/de/kontakt' },
        },
    };
}

export default async function ContactPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.contact')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.contact')}</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
                    {/* Contact Info — fully server-rendered */}
                    <div className="space-y-8">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <MapPin className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Adres</h3>
                                <p className="text-muted-foreground">
                                    Art Medical Center
                                    <br />
                                    Szczecin, Polska
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Phone className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Telefon</h3>
                                <p className="text-muted-foreground">+48 91 820 20 20</p>
                                <p className="text-muted-foreground">+48 797 702 401</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Mail className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Email</h3>
                                <p className="text-muted-foreground">amc@artmedicalcenter.eu</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Clock className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Godziny otwarcia</h3>
                                <p className="text-muted-foreground">
                                    Pon-Pt: 8:00 - 18:00
                                    <br />
                                    Sob: 9:00 - 14:00
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Contact Form — client island with Server Action */}
                    <ContactForm />
                </div>
            </div>
        </main>
    );
}
