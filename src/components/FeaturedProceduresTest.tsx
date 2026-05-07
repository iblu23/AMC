'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Procedure } from '@/services/adminApi/types';
import { getFeaturedProcedures } from '@/services/publicApiClient';

const HERO_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

// Simple glass background
const WARM_GLASS_BG =
    'linear-gradient(160deg, rgba(255, 253, 250, 0.78) 0%, rgba(252, 248, 242, 0.74) 45%, rgba(250, 245, 238, 0.70) 100%)';

// Simplified card with just one Link wrapper
const SimpleProcedureCard = ({
    procedure,
    index,
    currentLang,
}: {
    procedure: Procedure;
    index: number;
    currentLang: string;
}) => {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
                delay: index * 0.07,
                duration: 0.55,
                ease: HERO_EASE,
            }}
            className="h-full"
        >
            <Link
                href={`/${currentLang}/zabiegi/${procedure.slug}`}
                className="group block h-full rounded-[2rem] overflow-hidden transition-all duration-500 hover:shadow-xl"
                style={{
                    background: WARM_GLASS_BG,
                    border: '1px solid rgba(206, 163, 120, 0.2)',
                }}
            >
                {/* Image */}
                <div className="relative h-56 shrink-0 overflow-hidden sm:h-72">
                    <img
                        src={
                            procedure.image_url ||
                            (procedure as Procedure & { imageUrl?: string }).imageUrl ||
                            '/images/procedures/general.png'
                        }
                        alt={procedure.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
                </div>

                {/* Content */}
                <div className="p-6 sm:p-7">
                    <h4
                        className="mb-3 font-script text-xl leading-snug tracking-tight sm:text-2xl"
                        style={{ color: 'rgba(46, 25, 43, 0.88)' }}
                    >
                        {procedure.name}
                    </h4>

                    <p
                        className="mb-5 line-clamp-2 text-sm leading-relaxed"
                        style={{ color: 'rgba(46, 25, 43, 0.50)' }}
                    >
                        {procedure.description || t('home.recommended.defaultDescription')}
                    </p>

                    <div className="flex items-center gap-1.5" style={{ color: 'rgb(119, 82, 98)' }}>
                        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.14em]">
                            {t('buttons.seeMore')}
                        </span>
                        <ArrowRight size={12} strokeWidth={1.75} />
                    </div>
                </div>
            </Link>
        </motion.div>
    );
};

// Test version with just basic functionality
export default function FeaturedProceduresTest() {
    const { i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getFeaturedProcedures(currentLang)
            .then((res) => setProcedures(res.data || []))
            .finally(() => setLoading(false));
    }, [currentLang]);

    if (loading) {
        return <div className="py-20 text-center">Loading...</div>;
    }

    return (
        <section className="py-10 bg-transparent">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <h2 className="text-center text-2xl mb-8" style={{ color: 'rgb(119, 82, 98)' }}>
                    SIMPLE TEST CAROUSEL
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {procedures.map((procedure, index) => (
                        <SimpleProcedureCard
                            key={procedure.id}
                            procedure={procedure}
                            index={index}
                            currentLang={currentLang}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
