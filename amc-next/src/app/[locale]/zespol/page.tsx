import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'zespol', title: t('seo.team.title'), description: t('seo.team.description') });
}

export default async function StaffPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const staff = await prisma.staff.findMany({
    where: { isActive: 1 },
    orderBy: { orderIndex: 'asc' },
  });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.team')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('home.team.label')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {staff.map((member) => (
            <div key={member.id} className="panel-glass-hover rounded-2xl p-6 border border-border/30 text-center">
              {member.imageUrl && (
                <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden bg-muted">
                  <img src={member.imageUrl} alt={member.name} className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <h3 className="text-xl font-semibold mb-1">{member.name}</h3>
              <p className="text-sm text-primary font-medium mb-2">{member.title}</p>
              {member.specialization && <p className="text-xs text-muted-foreground mb-3">{member.specialization}</p>}
              {member.bio && <p className="text-sm text-muted-foreground line-clamp-3">{member.bio}</p>}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
