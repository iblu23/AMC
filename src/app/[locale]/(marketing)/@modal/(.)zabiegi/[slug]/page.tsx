import { notFound } from 'next/navigation';
import type { ProcedureItem } from '@/components/ProcedureModal';
import { getProcedureInService } from '@/server/services/proceduresService';
import ProcedureSlugModal from '../../ProcedureSlugModal';

interface ProcedureRecord {
    slug?: string | null;
    name?: string | null;
    description?: string | null;
    detailed_description?: string | null;
    image_url?: string | null;
    price?: number | null;
    duration_minutes?: number | null;
    requirements?: string | null;
    preparations?: string | null;
    contraindications?: string | null;
    adverse_events?: string | null;
    subcategory?: string | null;
    assigned_staff?: ProcedureItem['assignedStaff'];
    steps?: ProcedureItem['steps'];
}

export default async function ProcedureModalInterceptPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;

    let procedure: ProcedureRecord | null = null;

    try {
        const result = await getProcedureInService(slug, locale);
        procedure = (result as unknown as ProcedureRecord) ?? null;
    } catch {
        notFound();
    }

    if (!procedure || !procedure.name) {
        notFound();
    }

    const modalProcedure: ProcedureItem = {
        slug: procedure.slug ?? slug,
        title: procedure.name,
        description: procedure.description ?? '',
        longDescription: procedure.detailed_description ?? undefined,
        image: procedure.image_url ?? undefined,
        price: procedure.price ?? undefined,
        duration: procedure.duration_minutes ?? undefined,
        requirements: procedure.requirements ?? undefined,
        preparations: procedure.preparations ?? undefined,
        contraindications: procedure.contraindications ?? undefined,
        adverseEvents: procedure.adverse_events ?? undefined,
        subcategory: procedure.subcategory ?? undefined,
        assignedStaff: procedure.assigned_staff,
        steps: procedure.steps,
    };

    return <ProcedureSlugModal procedure={modalProcedure} />;
}
