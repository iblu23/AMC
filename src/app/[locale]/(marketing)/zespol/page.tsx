'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { StaffModal } from '@/components/StaffModal';
import { StaffCarousel } from '@/components/StaffCarousel';
import { adminApi, type Staff } from '@/services/adminApi';
import SectionIntroBackground from '@/components/SectionIntroBackground';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SEO } from '@/components/SEO';
import { DOCTORS } from '@/lib/seoConfig';
import { buildPhysicianSchema, buildMedicalClinicSchema } from '@/lib/medicalSchema';

interface StaffMember {
    id?: number;
    name: string;
    role: string;
    image: string;
    bio: string;
    isArturSliwinski: boolean;
}

export default function StaffPage() {
    const { t } = useTranslation();
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
    const [staffFromApi, setStaffFromApi] = useState<Staff[]>([]);
    const [loadError, setLoadError] = useState(false);
    const [loading, setLoading] = useState(true);

    const { i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    useEffect(() => {
        loadStaff();
    }, [currentLang]);

    const loadStaff = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await adminApi.getStaff(true, currentLang);
            setStaffFromApi(response.data || []);
        } catch (error) {
            console.error('Failed to load staff:', error);
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    const introTitleSegments = `${t('staff.title')} ${t('staff.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const specialists: StaffMember[] = useMemo(() => {
        return staffFromApi
            .filter((member) => member.is_active)
            .sort((a, b) => a.order_index - b.order_index)
            .map((member) => ({
                id: member.id,
                name: member.name,
                role: member.title + (member.specialization ? ` - ${member.specialization}` : ''),
                image: member.image_url || '/team/artursliwinski.jpg',
                bio: member.bio || t('staff.member.bio'),
                isArturSliwinski: member.name.toLowerCase().includes('artur'),
            }));
    }, [staffFromApi, t]);

    const doctorSchemas = DOCTORS.filter((d) =>
        d.medicalSpecialty.some((s) =>
            [
                'Plastic Surgery',
                'Reconstructive Surgery',
                'Aesthetic Surgery',
                'General Surgery',
                'Oncological Surgery',
                'Orthopedics',
                'Traumatology',
                'Gynecology',
                'Obstetrics',
                'Anesthesiology',
            ].includes(s)
        )
    ).map((doctor) => buildPhysicianSchema(doctor));

    return (
        <div className="pt-32 pb-20 min-h-screen bg-transparent relative overflow-hidden">
            <SEO
                title="Our Medical Team – Board-Certified Specialists"
                description="Meet the expert team at Art Medical Center AMC in Szczecin. Led by Dr. Artur Śliwiński, a board-certified plastic surgeon with 15+ years of experience."
                canonical="/zespol"
                keywords={[
                    'plastic surgeon Szczecin',
                    'Dr Artur Śliwiński',
                    'medical team',
                    'board-certified plastic surgeon',
                    'zespół medyczny',
                ]}
                structuredData={[buildMedicalClinicSchema(), ...doctorSchemas]}
                medical={{
                    contentType: 'MedicalTeamPage',
                }}
            />
            <PageIntroBackground />
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
                {/* Premium Glass Panel Intro */}
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-2xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[1.75rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[1.75rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[1.75rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[1.75rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-8 md:px-10 md:py-10">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-6"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.1 }}
                                            >
                                                <div className="relative w-10 h-10 md:w-12 md:h-12">
                                                    <Image
                                                        src="/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-0.5"
                                                        sizes="(max-width: 768px) 40px, 48px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title */}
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

                                            {/* Decorative line with gradient */}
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

                                            {/* Subtitle */}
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

                                            {/* Bottom decorative element */}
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

                {loading ? (
                    <div className="flex justify-center py-16">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
                    <StaffCarousel specialists={specialists} onSelectStaff={setSelectedStaff} />
                )}
            </div>

            <StaffModal selectedItem={selectedStaff} onClose={() => setSelectedStaff(null)} />
        </div>
    );
}
