'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { LayoutGroup, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { logger } from '@/lib/client-logger';
import type { StaffMember as ModalStaffMember } from '@/components/StaffModal';
import { StaffCarousel } from '@/components/StaffCarousel';
import { adminApi, type Staff } from '@/services/adminApi';
import PageIntroBackground from '@/components/PageIntroBackground';

const StaffModal = dynamic(() => import('@/components/StaffModal').then((mod) => mod.StaffModal), {
    ssr: false,
    loading: () => null,
});

interface StaffMember extends ModalStaffMember {
    image: string;
    bio: string;
    isArturSliwinski: boolean;
    slug?: string;
}

export default function StaffPageClient() {
    const { t, i18n } = useTranslation();
    const pathname = usePathname();
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
    const [staffFromApi, setStaffFromApi] = useState<Staff[]>([]);
    const [loadError, setLoadError] = useState(false);
    const [loading, setLoading] = useState(true);

    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    const loadStaff = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await adminApi.getStaff(true, currentLang);
            setStaffFromApi(response.data || []);
        } catch (error) {
            logger.error('Failed to load staff:', { error });
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStaff();
    }, [currentLang]); // loadStaff is stable within the render cycle

    const introTitleSegments = `${t('staff.title')} ${t('staff.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const parseList = (value?: string) =>
        (value ?? '')
            .split(/[,\n]/)
            .map((item) => item.trim())
            .filter(Boolean);

    const specialists: StaffMember[] = useMemo(() => {
        return staffFromApi
            .filter((member) => member.is_active)
            .sort((a, b) => a.order_index - b.order_index)
            .map((member) => {
                const specializations = parseList(member.specialties || member.specialization);

                return {
                    id: member.id,
                    name: member.name,
                    role:
                        member.title + (member.specialization ? ` - ${member.specialization}` : ''),
                    image: member.image_url || '/team/artursliwinski.jpg',
                    bio: member.bio || t('staff.member.bio'),
                    isArturSliwinski: member.name.toLowerCase().includes('artur'),
                    specializations: specializations.length > 0 ? specializations : undefined,
                    topSkills: member.top_skills || undefined,
                    patientStyle: member.patient_style || undefined,
                    groupsClubs: parseList(member.groups_clubs),
                    bestProcedures: parseList(member.best_procedures),
                    notableAchievements: parseList(member.achievements),
                    stats: {
                        totalSurgeries: member.total_surgeries,
                        happyPatientsPercent: member.happy_patients_percent,
                    },
                    slug: member.slug || undefined,
                };
            });
    }, [staffFromApi, t]);

    const { listingPath, currentSlug } = useMemo(() => {
        const normalizedPath =
            pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
        const segments = normalizedPath.split('/').filter(Boolean);

        if (segments.length < 2) {
            return { listingPath: normalizedPath, currentSlug: null as string | null };
        }

        const section = segments[1];
        const isStaffSection = section === 'zespol' || section === 'team';
        if (!isStaffSection) {
            return { listingPath: normalizedPath, currentSlug: null as string | null };
        }

        const basePath = `/${segments.slice(0, 2).join('/')}`;
        if (segments.length === 2) {
            return { listingPath: basePath, currentSlug: null as string | null };
        }

        return { listingPath: basePath, currentSlug: segments[2] || null };
    }, [pathname]);

    useEffect(() => {
        if (!currentSlug) {
            setSelectedStaff(null);
            return;
        }

        const matched = specialists.find((member) => member.slug === currentSlug) ?? null;
        setSelectedStaff(matched);
    }, [currentSlug, specialists]);

    const handleSelectStaff = useCallback(
        (member: StaffMember) => {
            if (!member.slug) return;
            setSelectedStaff(member);
            if (window.location.pathname !== `${listingPath}/${member.slug}`) {
                window.history.pushState(null, '', `${listingPath}/${member.slug}`);
            }
        },
        [listingPath]
    );

    const handleCloseStaffModal = useCallback(() => {
        setSelectedStaff(null);
        if (window.location.pathname !== listingPath) {
            window.history.pushState(null, '', listingPath);
        }
    }, [listingPath]);

    return (
        <div className="pt-32 pb-20 min-h-screen bg-transparent relative overflow-hidden">
            <PageIntroBackground />
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <div className="relative max-w-2xl mx-auto">
                            {/* Layer 0: Ambient glow */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <div className="relative rounded-[1.75rem]">
                                    {/* Purple gradient border frame */}
                                    <div className="absolute -inset-[20px] rounded-[1.75rem] bg-gradient-to-r from-primary/70 via-primary/50 to-primary/70 opacity-[0.35] group-hover:opacity-[0.45] transition-opacity duration-300 pointer-events-none" />
                                    {/* Inner glow border */}
                                    <div
                                        className="absolute -inset-[16px] rounded-[1.75rem] blur-sm pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(206, 162, 119, 0.15) 50%, rgba(139, 92, 246, 0.2) 100%)',
                                        }}
                                    />
                                    <div
                                        className="relative rounded-[1.75rem] bg-white dark:bg-gray-900 backdrop-blur-xl border border-white/30 dark:border-white/10"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />
                                        <div className="relative z-10 px-6 py-8 md:px-10 md:py-10">
                                            <motion.div
                                                className="flex justify-center mb-6"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.1 }}
                                            >
                                                <div className="relative w-10 h-10 md:w-12 md:h-12">
                                                    <Image
                                                        src="/Kwiatek.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-0.5"
                                                        sizes="(max-width: 768px) 40px, 48px"
                                                    />
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>
                                            <motion.h1
                                                className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-[1.2] text-center mb-5"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <span className="text-foreground">
                                                    {introTitleSegments.map((segment, index) => (
                                                        <span key={segment + index}>
                                                            <span>{segment}</span>
                                                            {index <
                                                                introTitleSegments.length - 1 && (
                                                                <span> </span>
                                                            )}
                                                        </span>
                                                    ))}
                                                </span>
                                            </motion.h1>
                                            <motion.div
                                                className="flex justify-center mb-5"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.3 }}
                                            >
                                                <div className="h-px w-20 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>
                                            <motion.p
                                                className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 15 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.4 }}
                                            >
                                                <span className="text-foreground/80">
                                                    {t('staff.subtitle')}
                                                </span>
                                            </motion.p>
                                            <motion.div
                                                className="flex justify-center mt-5"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.4, delay: 0.5 }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1 h-1 rounded-full bg-primary/40" />
                                                    <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <LayoutGroup id="staff-shared-elements">
                    {loading ? (
                        <div className="flex justify-center py-16">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                        </div>
                    ) : loadError ? (
                        <div className="flex flex-col items-center justify-center py-16 gap-4">
                            <p className="text-muted-foreground text-sm">
                                {t(
                                    'errors.loadFailed',
                                    'Nie udało się załadować danych. Spróbuj ponownie.'
                                )}
                            </p>
                            <button
                                onClick={loadStaff}
                                className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition-colors"
                            >
                                {t('buttons.retry', 'Spróbuj ponownie')}
                            </button>
                        </div>
                    ) : (
                        <StaffCarousel
                            specialists={specialists}
                            onSelectStaff={handleSelectStaff}
                        />
                    )}

                    {selectedStaff ? (
                        <StaffModal selectedItem={selectedStaff} onClose={handleCloseStaffModal} />
                    ) : null}
                </LayoutGroup>
            </div>
        </div>
    );
}
