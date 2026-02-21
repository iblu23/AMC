/** NEXT.JS PREP: [Status: NEEDS_FIX] — app/[locale]/zespol/page.tsx
 * 'use client' required — framer-motion, useState, useEffect, useTranslation.
 * BLOCKERS: useTranslation→useTranslations, fetch staff from Prisma server-side.
 * Consider: Server Component wrapper with client StaffCarousel/StaffModal islands.
 */
import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { StaffModal } from '../components/StaffModal';
import { StaffCarousel } from '../components/StaffCarousel';
import { adminApi, type Staff } from '../services/adminApi';
import SectionIntroBackground from '../components/SectionIntroBackground';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';
import { DOCTORS } from '../lib/seoConfig';
import { buildPhysicianSchema, buildMedicalClinicSchema } from '../lib/medicalSchema';

interface StaffMember {
    id?: number;
    name: string;
    role: string;
    image: string;
    bio: string;
    isArturSliwinski: boolean;
}

const StaffPage = () => {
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

    // Split title segments like in OurCenterContent
    const introTitleSegments = `${t('staff.title')} ${t('staff.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    // Use API staff data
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

    // Build structured data for all doctors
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
                {/* Intro Section */}
                <section
                    data-bp="team-intro"
                    className="relative pt-6 pb-4 overflow-visible bg-transparent"
                >
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-full max-w-2xl aspect-square max-h-[300px]">
                            <SectionIntroBackground pageKey="staff" />
                        </div>
                    </div>
                    <motion.div
                        className="relative group w-full max-w-2xl mx-auto aspect-square max-h-[300px] flex items-center justify-center"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{
                            scale: 1.01,
                            y: -2,
                            transition: { duration: 0.3, ease: 'easeOut' },
                        }}
                    >
                        {/* Layer 0: Beige glow (behind purple) */}
                        <div
                            className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                opacity: '0.18',
                            }}
                        />

                        {/* Layer 1: Glow effect */}
                        <div
                            className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                opacity: 'var(--glow-opacity, 0.35)',
                            }}
                        />

                        {/* Layer 3: Main panel */}
                        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                    {/* Layer 5: Inner Glass Panel */}
                                    <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                <span className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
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

                                            <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                <span className="text-black font-bold drop-shadow-sm">
                                                    {t('staff.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                            />
                                        </div>

                                        {/* Shimmer effect inside panel */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 1.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </section>

                {/* Staff Carousel - Nested inside perfectly aligned container */}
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
};

export default StaffPage;
