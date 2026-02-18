import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('home.team.label'),
        description:
            'Poznaj zespół specjalistów Art Medical Center w Szczecinie — doświadczeni chirurdzy plastyczni i lekarze medycyny estetycznej.',
        alternates: {
            canonical: `/${locale}/zespol`,
            languages: { pl: '/pl/zespol', en: '/en/zespol', de: '/de/zespol' },
        },
    };
}

export default async function StaffPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let staff: {
        id: number;
        name: string;
        title: string;
        specialization: string | null;
        imageUrl: string | null;
    }[] = [];

    try {
        staff = await prisma.staff.findMany({
            where: { isActive: 1 },
            orderBy: { orderIndex: 'asc' },
            select: {
                id: true,
                name: true,
                title: true,
                specialization: true,
                imageUrl: true,
            },
        });
    } catch {
        // DB may not be available during build
    }

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.team')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold mb-4">
                        {t('home.team.label')}
                    </h1>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {staff.map((member) => (
                        <div
                            key={member.id}
                            className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                        >
                            {member.imageUrl && (
                                <div className="relative h-64 w-full">
                                    <Image
                                        src={member.imageUrl}
                                        alt={member.name}
                                        fill
                                        className="object-cover"
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    />
                                </div>
                            )}
                            <div className="p-6">
                                <h3 className="text-xl font-semibold mb-1">{member.name}</h3>
                                <p className="text-primary font-medium mb-2">{member.title}</p>
                                {member.specialization && (
                                    <p className="text-sm text-muted-foreground">
                                        {member.specialization}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
