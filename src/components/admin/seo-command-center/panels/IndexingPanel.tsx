import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';

export default function IndexingPanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    return (
        <div className="space-y-4">
            <p className="text-sm text-[#5A6A7E]">
                Per-page meta robots, noindex flags, breadcrumb rendering and hreflang overrides.
                Use <span className="font-mono">noindex, follow</span> for admin screens,
                thank-you pages, legacy duplicates.
            </p>
            <PageSeoEditor
                locale={locale}
                canManage={canManage}
                sections={['indexing']}
                onStatus={setStatusMessage}
                onError={setErrorMessage}
            />
        </div>
    );
}
