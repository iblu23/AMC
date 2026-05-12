'use client';

import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';

// Module-level flag: preload the StaffModal chunk once and never again.
let _staffModalChunkPrefetched = false;
function preloadStaffModalChunk(): void {
    if (_staffModalChunkPrefetched) return;
    _staffModalChunkPrefetched = true;
    void import('@/components/StaffModal');
}
import { usePathname } from 'next/navigation';
import { LayoutGroup } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { logger } from '@/lib/client-logger';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import type {
    StaffMember as ModalStaffMember,
    StaffModalOriginRect,
} from '@/components/StaffModal';
import { StaffCarousel } from '@/components/StaffCarousel';
import { fetchPublicStaff, type Staff } from '@/services/public/staffApi';
import PageIntroBackground from '@/components/PageIntroBackground';
import { LoadingBar } from '@/components/loading';
import SectionIntroPanel from '@/components/SectionIntroPanel';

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
    const [selectedStaffOrigin, setSelectedStaffOrigin] = useState<StaffModalOriginRect | null>(
        null
    );
    const [staffFromApi, setStaffFromApi] = useState<Staff[]>([]);
    const [loadError, setLoadError] = useState(false);
    const [loading, setLoading] = useState(true);
    // Warm-standby: keep the last selected staff so StaffModal stays in the tree after close.
    const lastStaffRef = useRef<StaffMember | null>(null);
    const [hasEverOpened, setHasEverOpened] = useState(false);

    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    const loadStaff = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await fetchPublicStaff(true, currentLang);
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

    const parseList = (value?: string) =>
        (value ?? '')
            .split(/[,\n]/)
            .map((item) => item.trim())
            .filter(Boolean);

    const specialists: StaffMember[] = useMemo(() => {
        return staffFromApi
            .filter((member) => member.is_active)
            .sort((a, b) => a.order_index - b.order_index || a.id - b.id)
            .map((member) => {
                const specializations = parseList(member.specialties || member.specialization);

                return {
                    id: member.id,
                    name: member.name,
                    role:
                        member.title + (member.specialization ? ` - ${member.specialization}` : ''),
                    image: resolveMediaUrl(member.image_url || '') || '/images/logo/logo.webp',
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
            setSelectedStaff((previous) => (previous === null ? previous : null));
            setSelectedStaffOrigin(null);
            return;
        }

        const matched = specialists.find((member) => member.slug === currentSlug) ?? null;
        setSelectedStaffOrigin(null);
        setSelectedStaff((previous) => {
            if (previous?.id === matched?.id) {
                return previous;
            }

            return matched;
        });
    }, [currentSlug, specialists]);

    const handleSelectStaff = useCallback(
        (member: StaffMember, originRect?: StaffModalOriginRect) => {
            if (!member.slug) return;
            lastStaffRef.current = member;
            setHasEverOpened(true);
            setSelectedStaffOrigin(originRect ?? null);
            setSelectedStaff(member);
            if (window.location.pathname !== `${listingPath}/${member.slug}`) {
                window.history.pushState(null, '', `${listingPath}/${member.slug}`);
            }
        },
        [listingPath]
    );

    const handleCloseStaffModal = useCallback(() => {
        setSelectedStaffOrigin(null);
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
                    <SectionIntroPanel
                        title={
                            <span
                                style={{
                                    color: 'rgb(119, 82, 98)',
                                }}
                            >
                                <span className="block">{t('staff.title')}</span>
                                <span className="block">{t('staff.titleHighlight')}</span>
                            </span>
                        }
                    />
                </section>

                <LayoutGroup id="staff-shared-elements">
                    {loading ? (
                        <LoadingBar variant="simple" size="lg" />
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
                            onMemberHover={preloadStaffModalChunk}
                        />
                    )}

                    {hasEverOpened && (
                        <StaffModal
                            selectedItem={selectedStaff ?? lastStaffRef.current}
                            open={!!selectedStaff}
                            onClose={handleCloseStaffModal}
                            originRect={selectedStaffOrigin}
                        />
                    )}
                </LayoutGroup>
            </div>
        </div>
    );
}
