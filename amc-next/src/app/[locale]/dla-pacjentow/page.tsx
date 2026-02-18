'use client';

import { useTranslations } from 'next-intl';

export default function ForPatientsPage() {
    const t = useTranslations();

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4 max-w-4xl">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.patients')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.patients')}</h1>
                </div>

                <div className="space-y-8">
                    <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                        <h2 className="text-2xl font-semibold mb-4 text-primary">
                            Przed zabiegiem
                        </h2>
                        <ul className="space-y-3 text-muted-foreground">
                            <li>Konsultacja wstępna z lekarzem specjalistą</li>
                            <li>Badania laboratoryjne i diagnostyczne</li>
                            <li>Omówienie planu leczenia i oczekiwanych rezultatów</li>
                            <li>Przygotowanie do zabiegu — zalecenia dietetyczne i lekowe</li>
                        </ul>
                    </div>

                    <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                        <h2 className="text-2xl font-semibold mb-4 text-primary">Po zabiegu</h2>
                        <ul className="space-y-3 text-muted-foreground">
                            <li>Opieka pooperacyjna i kontrole</li>
                            <li>Zalecenia dotyczące rekonwalescencji</li>
                            <li>Kontakt telefoniczny z lekarzem prowadzącym</li>
                            <li>Wizyty kontrolne w wyznaczonych terminach</li>
                        </ul>
                    </div>

                    <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                        <h2 className="text-2xl font-semibold mb-4 text-primary">Finansowanie</h2>
                        <p className="text-muted-foreground">
                            Oferujemy elastyczne formy płatności, w tym raty. Skontaktuj się z nami,
                            aby poznać szczegóły.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
