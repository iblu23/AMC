import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';

export const revalidate = 86400;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('home.about.title'),
        description:
            'Poznaj Art Medical Center w Szczecinie — luksusowa klinika medycyny estetycznej. Nasza misja, doświadczenie, technologia i komfort.',
        alternates: {
            canonical: `/${locale}/nasze-centrum`,
            languages: {
                pl: '/pl/nasze-centrum',
                en: '/en/nasze-centrum',
                de: '/de/nasze-centrum',
            },
        },
    };
}

export default async function OurCenterPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.about')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('home.about.title')}</h1>
                    <p className="text-muted-foreground mt-4 max-w-2xl mx-auto">
                        {t('home.about.description')}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto">
                    <div className="space-y-6">
                        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                            <h3 className="text-xl font-semibold mb-3 text-primary">Nasza Misja</h3>
                            <p className="text-muted-foreground">
                                Art Medical Center to miejsce, gdzie luksus spotyka się z nauką.
                                Naszą misją jest zapewnienie najwyższego standardu opieki medycznej
                                w dziedzinie chirurgii plastycznej i medycyny estetycznej.
                            </p>
                        </div>
                        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                            <h3 className="text-xl font-semibold mb-3 text-primary">
                                Doświadczenie
                            </h3>
                            <p className="text-muted-foreground">
                                Nasz zespół składa się z doświadczonych specjalistów z wieloletnim
                                doświadczeniem w chirurgii plastycznej, medycynie estetycznej i
                                pokrewnych dziedzinach.
                            </p>
                        </div>
                    </div>
                    <div className="space-y-6">
                        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                            <h3 className="text-xl font-semibold mb-3 text-primary">Technologia</h3>
                            <p className="text-muted-foreground">
                                Korzystamy z najnowocześniejszego sprzętu i technologii, aby
                                zapewnić bezpieczeństwo i najlepsze rezultaty dla naszych pacjentów.
                            </p>
                        </div>
                        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
                            <h3 className="text-xl font-semibold mb-3 text-primary">Komfort</h3>
                            <p className="text-muted-foreground">
                                Nasze wnętrza zostały zaprojektowane z myślą o komforcie pacjentów,
                                tworząc atmosferę spokoju i luksusu.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
