import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { Mail, MapPin, Phone, Clock } from 'lucide-react';

export const revalidate = 3600;

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'kontakt', title: t('seo.contact.title'), description: t('seo.contact.description') });
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.contact')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('seo.contact.description')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          {/* Contact Info */}
          <div className="space-y-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t('contact.info.labels.address')}</h3>
                <p className="text-muted-foreground text-sm">Art Medical Center<br />ul. Wojska Polskiego 7<br />70-471 Szczecin, Polska</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Phone className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t('contact.info.labels.phone')}</h3>
                <a href="tel:+48914336981" className="text-muted-foreground text-sm hover:text-primary transition-colors">+48 91 433 69 81</a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t('contact.info.labels.email')}</h3>
                <a href="mailto:recepcja@artmedicalcenter.pl" className="text-muted-foreground text-sm hover:text-primary transition-colors">recepcja@artmedicalcenter.pl</a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t('contact.info.labels.hours')}</h3>
                <p className="text-muted-foreground text-sm">{t('contact.info.hours.weekdays')}<br />{t('contact.info.hours.saturday')}</p>
              </div>
            </div>

            {/* Map */}
            <div className="rounded-2xl overflow-hidden h-64 border border-border/30">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2376.8!2d14.5406!3d53.4227!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNTPCsDI1JzIxLjYiTiAxNMKwMzInMjYuMiJF!5e0!3m2!1spl!2spl!4v1"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Art Medical Center Szczecin"
              />
            </div>
          </div>

          {/* Contact Form */}
          <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
            <h2 className="text-2xl font-semibold mb-6">{t('contact.info.title')}</h2>
            <form className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium mb-1">{t('contact.form.name')}</label>
                <input id="name" type="text" className="w-full px-4 py-3 rounded-xl border border-border/50 bg-background/50 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" required />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">{t('contact.form.email')}</label>
                <input id="email" type="email" className="w-full px-4 py-3 rounded-xl border border-border/50 bg-background/50 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" required />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium mb-1">Telefon</label>
                <input id="phone" type="tel" className="w-full px-4 py-3 rounded-xl border border-border/50 bg-background/50 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" />
              </div>
              <div>
                <label htmlFor="message" className="block text-sm font-medium mb-1">{t('contact.form.message')}</label>
                <textarea id="message" rows={5} className="w-full px-4 py-3 rounded-xl border border-border/50 bg-background/50 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors resize-none" required />
              </div>
              <button type="submit" className="w-full px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:shadow-primary transition-all duration-300">
                {t('contact.form.submit')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
