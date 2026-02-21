import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'galeria', title: t('seo.gallery.title'), description: t('seo.gallery.description') });
}

export default async function GalleryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const sections = await prisma.gallerySection.findMany({
    where: { isActive: 1 },
    orderBy: { orderIndex: 'asc' },
    include: { photos: { orderBy: { orderIndex: 'asc' } } },
  });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.gallery')}</h1>
        </div>
        {sections.map((section) => (
          <div key={section.id} className="mb-16">
            <h2 className="text-2xl font-semibold mb-2">{section.title}</h2>
            {section.description && <p className="text-muted-foreground mb-6">{section.description}</p>}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {section.photos.map((photo) => (
                <div key={photo.id} className="rounded-xl overflow-hidden bg-muted aspect-square">
                  <img src={photo.url} alt={photo.altText || section.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
                </div>
              ))}
            </div>
            {section.photos.length === 0 && <p className="text-muted-foreground text-sm">Brak zdjęć w tej sekcji.</p>}
          </div>
        ))}
        {sections.length === 0 && <p className="text-center text-muted-foreground py-12">Galeria jest pusta.</p>}
      </div>
    </main>
  );
}
