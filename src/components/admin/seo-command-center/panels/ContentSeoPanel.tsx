import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';

export default function ContentSeoPanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
    overview,
}: PanelProps) {
    const missingTitles = overview?.summary.totalMissingTitles ?? 0;
    const missingDesc = overview?.summary.totalMissingDescriptions ?? 0;

    return (
        <div className="space-y-6">
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <Stat
                    label="Missing entity titles"
                    value={missingTitles}
                    tone={missingTitles === 0 ? 'good' : 'warn'}
                />
                <Stat
                    label="Missing entity descriptions"
                    value={missingDesc}
                    tone={missingDesc === 0 ? 'good' : 'warn'}
                />
                <Stat
                    label="Duplicate titles"
                    value={overview?.summary.duplicateTitleCount ?? 0}
                    tone={
                        (overview?.summary.duplicateTitleCount ?? 0) === 0 ? 'good' : 'warn'
                    }
                />
            </div>

            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Per-entity management
                </h3>
                <p className="text-xs text-[#5A6A7E] mb-3">
                    Title / description copy for procedures, staff, news and patient content is
                    managed in each entity&apos;s own editor. Use the deep-links below to jump
                    straight to them.
                </p>
                <div className="flex flex-wrap gap-2">
                    <DeepLink hash="#procedures" label="Procedures" />
                    <DeepLink hash="#staff" label="Staff" />
                    <DeepLink hash="#news" label="News" />
                    <DeepLink hash="#patient-content" label="Patient content" />
                    <DeepLink hash="#local-seo" label="Local SEO (locations)" />
                    <DeepLink hash="#prices" label="Price list" />
                </div>
            </div>

            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Page-level focus keywords
                </h3>
                <PageSeoEditor
                    locale={locale}
                    canManage={canManage}
                    sections={['content']}
                    onStatus={setStatusMessage}
                    onError={setErrorMessage}
                />
            </div>
        </div>
    );
}

function Stat({
    label,
    value,
    tone,
}: {
    label: string;
    value: number;
    tone: 'good' | 'warn';
}) {
    const toneClass =
        tone === 'good'
            ? 'border-[#C6E2C6] bg-[#F4FAF4] text-[#1D5A1D]'
            : 'border-[#F3DFB1] bg-[#FFF9EF] text-[#7A5100]';
    return (
        <div className={`rounded-lg border p-3 ${toneClass}`}>
            <div className="text-xs font-semibold uppercase opacity-70">{label}</div>
            <div className="text-2xl font-semibold">{value}</div>
        </div>
    );
}

function DeepLink({ hash, label }: { hash: string; label: string }) {
    return (
        <a
            href={hash}
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm text-[#1D5394] hover:bg-[#F4F6F8]"
        >
            {label}
        </a>
    );
}
